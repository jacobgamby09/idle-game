<script lang="ts">
  // Heroes: det fælles gear øverst og derunder én helt ad gangen med level, XP og de vigtigste tal.
  // Med flere helte vælges helten i heltevælgeren, som i Zones og Ascension (Jacobs ønske 24. nov. 2026), så skærmen ikke bliver lang.
  // Boksen har heltens skill points (ét pr. level, se SkillPoints.svelte), og nederst fører en linje til Ascension, når den er låst op.
  // Gear giver grundtallene, og hvert level ganger Damage og Health op (LEVEL_BONUS).
  import {
    DEPTHS, KEYSTONES, LOOP2, RUNS, accountOpen, accountPower, totalHeroLevels, mineBossDef, totalAscensions, ascensionUnlocked, atCap, bossDef, canAscend, fmt, heroMount, heroStats, keystoneSlot, levelCap, levelMult, mobDef, pointsToPlace, slotOpen, starsFree, zdDef,
    xpBoost, xpToNext, zoneDef, ATLAS, type Hero,
  } from '../core/index';
  import GearSlots from './GearSlots.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import SkillPoints from './SkillPoints.svelte';
  import { essenceIcon } from './art/sprites';
  import { game, go, ui } from './game.svelte';
  import { showHint } from './hint.svelte';
  import { HERO_STAT_HINT } from './labels';

  const index = $derived(Math.min(ui.hero, game.heroes.length - 1));
  const hero = $derived(game.heroes[index]!);
  const d = $derived(heroStats(game, hero));
  const need = $derived(xpToNext(hero.level));
  const boss = $derived(hero.fight.mode === 'boss' && hero.fight.boss ? bossDef(hero.fight.boss) : null);
  const mob = $derived(mobDef(hero.target));
  const cap = $derived(levelCap(hero.ascensions));
  const capped = $derived(atCap(hero));
  const mount = $derived(heroMount(game, hero));
  /** Heltens Keystone står her, når den første er fundet, så Heroes giver det fulde overblik (Jacobs ønske 28. nov. 2026). Den skiftes på Relics (version 90). */
  const stoneSlot = $derived(keystoneSlot(game));
  const stone = $derived(hero.keystone ? KEYSTONES.find(k => k.id === hero.keystone)! : null);
  /** En helt, der har points eller en stjerne at sætte, får en prik i vælgeren, så det ikke gemmer sig bag den anden helt. */
  const waiting = (h: Hero) => pointsToPlace(h) > 0 || starsFree(h) > 0;
</script>

<div class="view-in">
  <div class="shead"><h1>Heroes</h1></div>

  <div class="shead"><h2>Shared gear</h2><button type="button" class="btn sm" onclick={() => go('gear')}>Manage gear</button></div>
  <GearSlots />

  <h2>Level and stats</h2>
  <HeroSwitch mark={waiting} />
  {#key hero.id}
    <section class="card hero">
      <div class="row">
        <span class="name">{hero.name}</span>
        <span class="chip" title="Level multiplies the Damage and Health from gear">Lv {hero.level}{Number.isFinite(cap) ? `/${cap}` : ''} · +{Math.round((levelMult(hero.level) - 1) * 100)}%</span>
      </div>
      <div class="meter xp"><i style="width:{capped ? 100 : Math.min(100, (hero.xp / need) * 100)}%"></i></div>
      <div class="row">
        <span class="sub">{#if capped}At the level cap{:else}XP {fmt(hero.xp)} / {fmt(need)}{/if}</span>
        <button type="button" class="where" title="Move {hero.name}" onclick={() => go(hero.fight.mode === 'mine' ? 'mining' : 'zones', index)}>
          {#if hero.fight.mode === 'mine'}Mine · {hero.fight.boss ? mineBossDef(hero.fight.boss).name : `Floor ${Math.max(1, hero.mine)}`}{:else if hero.fight.delve}{zdDef(hero.fight.delve).name}{:else if hero.fight.mode === 'dungeon'}The Spire · Floor {hero.fight.floor}{:else if ATLAS.on}Atlas · {boss ? boss.name : mob.name}{:else}{zoneDef(boss ? boss.zone : mob.zone).name} · {boss ? boss.name : mob.name}{/if}
        </button>
      </div>
      <div class="stats" class:four={slotOpen(game, 'shield')}>
        <!-- Et tryk på et tal viser, hvad det gør (version 85). -->
        <button type="button" class="st" onclick={e => showHint(e, 'Damage', HERO_STAT_HINT.damage)}><small>Damage<i aria-hidden="true">?</i></small><b>{fmt(d.damage)}</b></button>
        <button type="button" class="st" onclick={e => showHint(e, 'Health', HERO_STAT_HINT.health)}><small>Health<i aria-hidden="true">?</i></small><b>{fmt(d.maxHp)}</b></button>
        <button type="button" class="st" onclick={e => showHint(e, 'Attack speed', HERO_STAT_HINT.speed)}><small>{slotOpen(game, 'shield') ? 'Speed' : 'Attack speed'}<i aria-hidden="true">?</i></small><b>{d.speed.toFixed(2)}/s</b></button>
        {#if slotOpen(game, 'shield')}<button type="button" class="st" onclick={e => showHint(e, 'Armor', HERO_STAT_HINT.armor)}><small>Armor<i aria-hidden="true">?</i></small><b>{fmt(d.block)}</b></button>{/if}
      </div>
      {#if d.critChance > 0 || d.pierce > 0 || mount || stoneSlot}
        <div class="more">
          {#if mount}<button type="button" class="mq" onclick={e => showHint(e, 'Charge', HERO_STAT_HINT.charge)}>Rides {mount.def.name} <b>Lv {mount.level}</b> · Charge ×<b>{d.charge.toFixed(2)}</b></button>{/if}
          {#if d.critChance > 0}<button type="button" class="mq" onclick={e => showHint(e, 'Crit', HERO_STAT_HINT.crit)}>Crit <b>{Math.round(d.critChance * 100)}%</b> ×<b>{d.critMult.toFixed(1)}</b><i aria-hidden="true">?</i></button>{/if}
          {#if d.pierce > 0}<button type="button" class="mq" onclick={e => showHint(e, 'Pierce', HERO_STAT_HINT.pierce)}>Pierce <b>{Math.round(d.pierce * 100)}%</b><i aria-hidden="true">?</i></button>{/if}
          {#if stoneSlot}<button type="button" class="stone" onclick={() => go('relics', index)}>Keystone <b>{stone ? stone.name : 'Empty'}</b> ›</button>{/if}
        </div>
      {/if}
      <SkillPoints {index} />
      {#if RUNS.on && accountOpen(game)}
        <!-- Total Hero Levels: summen af alle heltes levels løfter hele kontoen, så det betaler sig at levle alle helte. -->
        <div class="thl">
          <button type="button" class="a-stat mq" onclick={e => showHint(e, 'Total Hero Levels', HERO_STAT_HINT.thl)}>Total Hero Levels <b>{totalHeroLevels(game)}</b><i aria-hidden="true">?</i></button>
          <span class="a-stat xp">+{Math.round((accountPower(game) - 1) * 100)}% Damage, Health</span>
          <span class="a-stat ore">+{Math.round(RUNS.thl.mining * totalHeroLevels(game) * 100)}% Mining</span>
        </div>
      {/if}
      {#if ascensionUnlocked(game)}
      <button type="button" class="asc" onclick={() => go('ascension', index)}>
        <span class="a-stat ess"><PixelIcon src={essenceIcon()} /> Ascension {hero.ascensions}</span>
        <span class="a-stat xp">XP ×{xpBoost(hero).toFixed(2)}</span>
        {#if LOOP2.on && totalAscensions(game) > 0}<span class="a-stat">Total {totalAscensions(game)}</span>{/if}
        <span class="a-go">{canAscend(hero) ? 'Ascend' : capped ? 'At the cap' : `Lv ${hero.level}/${cap}`} ›</span>
      </button>
      {/if}
    </section>
  {/key}
</div>

<style>
  .hero { padding: 12px 12px 0; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .name { font: 700 16px var(--f-mono); }
  .where { background: none; border: 0; padding: 0; font: 600 11px var(--f-mono); color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; text-align: right; }
  .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--rule); margin: 2px -12px 0; }
  .stats.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .st { padding: 8px 12px 10px; border: 0; border-right: 1px solid var(--rule); min-width: 0; background: none; color: inherit; text-align: left; cursor: pointer; }
  .st small i, .mq i { display: inline-grid; place-items: center; width: 11px; height: 11px; margin-left: 4px; border-radius: 50%; background: color-mix(in srgb, var(--muted) 28%, transparent); font: 700 8px var(--f-mono); font-style: normal; letter-spacing: 0; color: var(--ink); vertical-align: 1px; }
  .more .mq, .thl .mq { background: none; border: 0; padding: 0; cursor: pointer; }
  .more .mq { font: inherit; color: inherit; }
  .st:last-child { border-right: 0; }
  .more { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 -12px; padding: 7px 12px 9px; border-top: 1px solid var(--rule); font: 500 11px var(--f-mono); color: var(--muted); }
  .more b { color: var(--ink); font-variant-numeric: tabular-nums; }
  .more .stone { background: none; border: 0; padding: 0; font: inherit; color: var(--gold); cursor: pointer; }
  .st small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .asc { display: flex; align-items: center; gap: 12px; margin: 0 -12px; padding: 10px 12px; border: 0; border-top: 1px solid var(--rule); background: var(--essence-soft); cursor: pointer; text-align: left; }
  .a-stat { display: inline-flex; align-items: center; gap: 5px; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .a-stat.ess { color: var(--essence); }
  .thl { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin: 0 -12px; padding: 10px 12px; border-top: 1px solid var(--rule); background: var(--bg); }
  .thl .a-stat { font-size: 11px; color: var(--muted); }
  .thl .a-stat b { color: var(--ink); font-size: 13px; }
  .thl .a-stat.xp { color: var(--hero); }
  .thl .a-stat.ore { color: var(--key); }
  .a-stat.xp { color: var(--hero); }
  .a-go { margin-left: auto; font: 700 12px var(--f-mono); color: var(--essence); white-space: nowrap; }
  .st b { display: block; font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
