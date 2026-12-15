<script lang="ts">
  // Heroes: en ren karakter-oversigt (version 92). Én helt ad gangen (heltevælgeren står øverst, når der er flere): level og den blå XP-bjælke,
  // de udregnede tal med tap-forklaringer, heltens abilities og Keystone, og nederst det fælles gear.
  // Der er ingen skill points længere: Atlas er talent-træet, og hvert level giver helten en fast bonus til Damage og Health (levelBonus).
  import {
    ABILITIES, ATLAS, KEYSTONES, LOOP2, RUNS, abilitiesUnlocked, abilityLevel, abilitySlots, accountOpen, accountPower, ascensionUnlocked, atCap, bossDef, canAscend, fmt,
    heroMount, heroStats, keystoneSlot, levelBonus, levelCap, mineBossDef, mobDef, slotOpen, slotsOf, totalAscensions, totalHeroLevels, xpBoost, xpToNext, zdDef, zoneDef,
  } from '../core/index';
  import GearSlots from './GearSlots.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon from './Icon.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import { essenceIcon } from './art/sprites';
  import { game, go, openFind, ui } from './game.svelte';
  import { showHint } from './hint.svelte';
  import { ABILITY_ICON, HERO_STAT_HINT } from './labels';

  const index = $derived(Math.min(ui.hero, game.heroes.length - 1));
  const hero = $derived(game.heroes[index]!);
  const d = $derived(heroStats(game, hero));
  const need = $derived(xpToNext(hero.level));
  const boss = $derived(hero.fight.mode === 'boss' && hero.fight.boss ? bossDef(hero.fight.boss) : null);
  const mob = $derived(mobDef(hero.target));
  const cap = $derived(levelCap(hero.ascensions));
  const capped = $derived(atCap(hero));
  const mount = $derived(heroMount(game, hero));
  /** Det, heltens level ganger dens Damage og Health med, nu og på næste level. */
  const lb = $derived(levelBonus(hero.level));
  const mult = (v: number) => (v >= 10 ? v.toFixed(1) : v.toFixed(2));
  /** Heltens Keystone står her, når den første er fundet. Den skiftes på Relics (version 90). */
  const stoneSlot = $derived(keystoneSlot(game));
  const stone = $derived(hero.keystone ? KEYSTONES.find(k => k.id === hero.keystone)! : null);
  /** Heltens abilities i opsættet til Atlas: ét felt pr. åbent slot. De vælges og løftes på Abilities. */
  const slots = $derived.by(() => {
    if (!abilitiesUnlocked(game)) return [];
    return slotsOf(hero, 'zones').slice(0, abilitySlots(hero, game)).map((raw, i) => {
      const id = raw && abilityLevel(game, raw) > 0 ? raw : null;
      return { i, id, name: id ? ABILITIES.find(a => a.id === id)!.name : 'Empty', level: id ? abilityLevel(game, id) : 0 };
    });
  });
</script>

<div class="view-in">
  <div class="shead"><h1>Heroes</h1></div>
  <HeroSwitch />
  {#key hero.id}
    <section class="card hero">
      <div class="row">
        <span class="name">{hero.name}</span>
        <button type="button" class="where" title="Move {hero.name}" onclick={() => go(hero.fight.mode === 'mine' ? 'mining' : 'zones', index)}>
          {#if hero.fight.mode === 'mine'}Mine · {hero.fight.boss ? mineBossDef(hero.fight.boss).name : `Floor ${Math.max(1, hero.mine)}`}{:else if hero.fight.delve}{zdDef(hero.fight.delve).name}{:else if hero.fight.mode === 'dungeon'}The Spire · Floor {hero.fight.floor}{:else if ATLAS.on}Atlas · {boss ? boss.name : mob.name}{:else}{zoneDef(boss ? boss.zone : mob.zone).name} · {boss ? boss.name : mob.name}{/if}
        </button>
        <span class="lvl">Lv {hero.level}{Number.isFinite(cap) ? `/${cap}` : ''}</span>
      </div>
      <!-- XP: samme blå linje og bjælke som på heltens kort på Overview. -->
      <div class="xp" class:capped>
        <div class="xs"><b>XP</b><span>{capped ? 'Max level' : `${fmt(Math.floor(hero.xp))} / ${fmt(Math.ceil(need))}`}</span></div>
        <span class="xbar" role="progressbar" aria-label="XP towards the next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(capped ? 100 : Math.min(100, (hero.xp / need) * 100))}><i style="width:{capped ? 100 : Math.min(100, (hero.xp / need) * 100)}%"></i></span>
      </div>
      <div class="row">
        <button type="button" class="lb" onclick={e => showHint(e, 'Hero Level', HERO_STAT_HINT.level)}>Level bonus <b>×{mult(lb.dmg)}</b> Damage · <span class="nb"><b>×{mult(lb.hp)}</b> Health<i aria-hidden="true">?</i></span></button>
      </div>
      <div class="stats" class:four={slotOpen(game, 'shield')}>
        <!-- Et tryk på et tal viser, hvad det gør (version 85). -->
        <button type="button" class="st" onclick={e => showHint(e, 'Damage', HERO_STAT_HINT.damage)}><small>Damage<i aria-hidden="true">?</i></small><b>{fmt(d.damage)}</b></button>
        <button type="button" class="st" onclick={e => showHint(e, 'Health', HERO_STAT_HINT.health)}><small>Health<i aria-hidden="true">?</i></small><b>{fmt(d.maxHp)}</b></button>
        <button type="button" class="st" onclick={e => showHint(e, 'Attack speed', HERO_STAT_HINT.speed)}><small>{slotOpen(game, 'shield') ? 'Speed' : 'Attack speed'}<i aria-hidden="true">?</i></small><b>{d.speed.toFixed(2)}/s</b></button>
        {#if slotOpen(game, 'shield')}<button type="button" class="st" onclick={e => showHint(e, 'Armor', HERO_STAT_HINT.armor)}><small>Armor<i aria-hidden="true">?</i></small><b>{fmt(d.block)}</b></button>{/if}
      </div>
      {#if d.critChance > 0 || d.pierce > 0 || mount}
        <div class="more">
          {#if mount}<button type="button" class="mq" onclick={e => showHint(e, 'Charge', HERO_STAT_HINT.charge)}>Rides {mount.def.name} <b>Lv {mount.level}</b> · Charge ×<b>{d.charge.toFixed(2)}</b></button>{/if}
          {#if d.critChance > 0}<button type="button" class="mq" onclick={e => showHint(e, 'Crit', HERO_STAT_HINT.crit)}>Crit <b>{Math.round(d.critChance * 100)}%</b> ×<b>{d.critMult.toFixed(1)}</b><i aria-hidden="true">?</i></button>{/if}
          {#if d.pierce > 0}<button type="button" class="mq" onclick={e => showHint(e, 'Pierce', HERO_STAT_HINT.pierce)}>Pierce <b>{Math.round(d.pierce * 100)}%</b><i aria-hidden="true">?</i></button>{/if}
        </div>
      {/if}
      {#if slots.length}
        <!-- Abilities: det, der sidder i heltens slots. De vælges og løftes på deres egen skærm. -->
        <button type="button" class="link" onclick={() => go('abilities', index)}>
          <span class="lh">Abilities</span>
          <span class="abs">
            {#each slots as c (c.i)}
              <span class="ab" class:none={!c.id}>{#if c.id}<Icon name={ABILITY_ICON[c.id]} size={14} />{/if}<b>{c.name}</b>{#if c.id}<em>Lv {c.level}</em>{/if}</span>
            {/each}
          </span>
          <span class="go" aria-hidden="true">›</span>
        </button>
      {/if}
      {#if stoneSlot}
        <button type="button" class="link" onclick={() => openFind(hero.keystone, index)}>
          <span class="lh">Keystone</span>
          <span class="abs"><span class="ab stone" class:none={!stone}><b>{stone ? stone.name : 'Empty'}</b></span></span>
          <span class="go" aria-hidden="true">›</span>
        </button>
      {/if}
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

  <div class="shead"><h2>Shared gear</h2><button type="button" class="btn sm" onclick={() => go('gear')}>Manage gear</button></div>
  <GearSlots />
</div>

<style>
  .hero { padding: 12px 12px 0; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .name { font: 700 16px var(--f-mono); }
  .lvl { font: 700 16px var(--f-mono); font-variant-numeric: tabular-nums; }
  /* XP: blå linje og bjælke, som på Overview (version 88). */
  .xp { display: flex; flex-direction: column; gap: 5px; }
  .xs { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .xs b { font: 700 11px/1 var(--f-mono); letter-spacing: .1em; color: var(--xp); }
  .xs span { font: 600 11px/1 var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .xbar { display: block; height: 8px; border-radius: 4px; background: var(--rule); overflow: hidden; }
  .xbar i { display: block; height: 100%; border-radius: 4px; background: var(--xp); transition: width .15s linear; }
  .xp.capped .xs b { color: var(--essence); }
  .xp.capped .xbar i { background: var(--essence); }
  .lb { background: none; border: 0; padding: 0; font: 500 11px var(--f-mono); color: var(--muted); cursor: pointer; text-align: left; }
  .lb b { color: var(--hero); font-variant-numeric: tabular-nums; }
  .lb .nb { white-space: nowrap; }
  .where { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; background: none; border: 0; padding: 0; font: 600 11px var(--f-mono); color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; text-align: left; }
  .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--rule); margin: 2px -12px 0; }
  .stats.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .st { padding: 8px 12px 10px; border: 0; border-right: 1px solid var(--rule); min-width: 0; background: none; color: inherit; text-align: left; cursor: pointer; }
  .st small i, .mq i, .lb i { display: inline-grid; place-items: center; width: 11px; height: 11px; margin-left: 4px; border-radius: 50%; background: color-mix(in srgb, var(--muted) 28%, transparent); font: 700 8px var(--f-mono); font-style: normal; letter-spacing: 0; color: var(--ink); vertical-align: 1px; }
  .more .mq, .thl .mq { background: none; border: 0; padding: 0; cursor: pointer; }
  .more .mq { font: inherit; color: inherit; }
  .st:last-child { border-right: 0; }
  .stats.four .st { padding: 8px 8px 10px; }
  .stats.four .st:first-child { padding-left: 12px; }
  .more { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 -12px; padding: 7px 12px 9px; border-top: 1px solid var(--rule); font: 500 11px var(--f-mono); color: var(--muted); }
  .more b { color: var(--ink); font-variant-numeric: tabular-nums; }
  .st small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  /* Abilities og Keystone: en rolig række hver, som fører til skærmen, hvor de vælges. */
  .link { display: flex; align-items: center; gap: 10px; margin: 0 -12px; padding: 9px 12px; border: 0; border-top: 1px solid var(--rule); background: none; color: inherit; cursor: pointer; text-align: left; }
  .lh { flex: none; width: 66px; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .abs { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 4px 12px; }
  .ab { display: inline-flex; align-items: center; gap: 5px; min-width: 0; color: var(--scroll); }
  .ab b { font: 700 12px var(--f-mono); color: var(--ink); white-space: nowrap; }
  .ab em { font: 600 10px var(--f-mono); font-style: normal; color: var(--muted); white-space: nowrap; }
  .ab.none b { color: var(--muted); font-weight: 600; }
  .ab.stone b { color: var(--gold); }
  .ab.stone.none b { color: var(--muted); }
  .go { flex: none; font: 700 14px var(--f-mono); color: var(--muted); }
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
