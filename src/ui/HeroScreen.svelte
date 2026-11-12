<script lang="ts">
  // Overblik over alle helte: det fælles gear øverst og én boks pr. helt med level, XP og de vigtigste tal.
  // Nederst i boksen fører en linje til heltens Ascension-skærm, når ascension er låst op.
  // Der er ingen stat points. Gear giver grundtallene, og hvert level ganger Damage og Health op (LEVEL_BONUS).
  import { LEVEL_BONUS, ascendGain, ascensionUnlocked, bossDef, fmt, heroStats, levelMult, mobDef, slotOpen, xpBoost, xpToNext, zoneDef } from '../core/index';
  import GearSlots from './GearSlots.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import { essenceIcon, starIcon } from './art/sprites';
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
      <div class="row">
        <span class="name">{hero.name}</span>
        <span class="chip" title="Level multiplies the Damage and Health from gear">Lv {hero.level} · +{Math.round((levelMult(hero.level) - 1) * 100)}%</span>
      </div>
      <div class="meter xp"><i style="width:{Math.min(100, (hero.xp / need) * 100)}%"></i></div>
      <div class="row">
        <span class="sub">XP {fmt(hero.xp)} / {fmt(need)}</span>
        <button type="button" class="where" title="Move {hero.name} on the Zones screen" onclick={() => go('zones', i)}>
          {zoneDef(boss ? boss.zone : mob.zone).name} · {boss ? boss.name : mob.name}
        </button>
      </div>
      <div class="stats" class:four={slotOpen(game, 'shield')}>
        <div class="st"><small>Damage</small><b>{fmt(d.damage)}</b></div>
        <div class="st"><small>Health</small><b>{fmt(d.maxHp)}</b></div>
        <div class="st"><small>{slotOpen(game, 'shield') ? 'Speed' : 'Attack speed'}</small><b>{d.speed.toFixed(2)}/s</b></div>
        {#if slotOpen(game, 'shield')}<div class="st" title="Taken off every hit the hero takes"><small>Block</small><b>{fmt(d.block)}</b></div>{/if}
      </div>
      {#if d.critChance > 0 || d.pierce > 0}
        <div class="more">
          {#if d.critChance > 0}<span title="Chance for a hit to be critical, and what a critical hit is multiplied by">Crit <b>{Math.round(d.critChance * 100)}%</b> ×<b>{d.critMult.toFixed(1)}</b></span>{/if}
          {#if d.pierce > 0}<span title="Share of an enemy's Armor that is ignored">Pierce <b>{Math.round(d.pierce * 100)}%</b></span>{/if}
        </div>
      {/if}
      {#if ascensionUnlocked(game)}
      <button type="button" class="asc" onclick={() => go('ascension', i)}>
        <span class="a-stat gold"><PixelIcon src={starIcon()} /> {hero.ascension.count}</span>
        <span class="a-stat ess"><PixelIcon src={essenceIcon()} /> {fmt(hero.ascension.essence)}</span>
        <span class="a-stat xp">+{Math.round((xpBoost(hero) - 1) * 100)}% XP</span>
        <span class="a-go">{ascendGain(hero, game) >= 1 ? `Ascend +${fmt(ascendGain(hero, game))}` : 'Ascension'} ›</span>
      </button>
      {/if}
    </section>
  {/each}

  <p class="sub">Gear gives the base numbers. Each level adds +{Math.round(LEVEL_BONUS * 100)}% Damage and Health on top. Levels reset on Prestige. Gear stays.</p>
</div>

<style>
  .hero { padding: 12px 12px 0; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .name { font: 700 16px var(--f-mono); }
  .where { background: none; border: 0; padding: 0; font: 600 11px var(--f-mono); color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; text-align: right; }
  .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--rule); margin: 2px -12px 0; }
  .stats.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .st { padding: 8px 12px 10px; border-right: 1px solid var(--rule); min-width: 0; }
  .st:last-child { border-right: 0; }
  .more { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 -12px; padding: 7px 12px 9px; border-top: 1px solid var(--rule); font: 500 11px var(--f-mono); color: var(--muted); }
  .more b { color: var(--ink); font-variant-numeric: tabular-nums; }
  .st small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .asc { display: flex; align-items: center; gap: 12px; margin: 0 -12px; padding: 10px 12px; border: 0; border-top: 1px solid var(--rule); background: var(--essence-soft); cursor: pointer; text-align: left; }
  .a-stat { display: inline-flex; align-items: center; gap: 5px; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .a-stat.gold { color: var(--gold); }
  .a-stat.ess { color: var(--essence); }
  .a-stat.xp { color: var(--hero); }
  .a-go { margin-left: auto; font: 700 12px var(--f-mono); color: var(--essence); white-space: nowrap; }
  .st b { display: block; font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
