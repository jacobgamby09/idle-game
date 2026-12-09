<script lang="ts">
  // Mastery, del 2: trophy board. Et samlet billede af samlingen, lavet til at blive vist frem.
  // Udtrykket er "ramme med plade" (valgt 11. nov. 2026, se art/trophy-bud.html): hver figur står i sine egne farver
  // i et mørkt felt med en ramme i trinnets metal og en plade forneden med navn og trin.
  // Rammer, tekst og former er almindeligt UI, så de står skarpt, og kun figurerne er pixel art i en hel skala.
  // Titel, antal trofæer, felterne og en linje med tal ligger i ét kort, så et skærmbillede står for sig selv.
  import {
    WORLDS, ZONES, fmt, masteryBonus, masteryCount, masteryDef, masteryTier, masteryTotals, masteryVisible, setMobs,
    type BonusKind, type MasteryDef,
  } from '../../core/index';
  import PixelIcon from '../PixelIcon.svelte';
  import { enemyArt, heroArt, silhouetteArt } from '../art/sprites';
  import { game } from '../game.svelte';
  import { masteryBonusText, masteryTierName, trophyName, zoneLabel } from '../labels';
  import MasteryTabs from './MasteryTabs.svelte';

  const totals = $derived(masteryTotals(game));
  const bonus = $derived(masteryBonus(game));
  const active = $derived((Object.keys(bonus) as BonusKind[]).filter(k => bonus[k] > 0));
  const top = $derived(game.heroes.reduce((a, h) => (h.level > a.level ? h : a)));
  const ascensions = $derived(game.heroes.reduce((n, h) => n + h.ascensions, 0));
  const played = $derived.by(() => {
    const m = Math.floor(game.time / 60), h = Math.floor(m / 60);
    return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
  });

  const world = masteryDef('set:world-' + WORLDS[0]!.id);
  /** Aktiviteterne nederst. De viser sig først, når de er låst op. */
  const activities = $derived([masteryDef('gear:merges'), masteryDef('ascension:count')].filter(d => masteryVisible(game, d)));
  const tier = (d: MasteryDef) => masteryTier(game, d);
  const label = (d: MasteryDef, t: number) => (t === 4 ? '★ ' : '') + masteryTierName(d, t);
  /** Figuren i sine egne farver, eller som mørk silhuet, når trofæet ikke er optjent. */
  const mobArt = (id: string, t: number) => (t ? enemyArt(id).frames[0]! : silhouetteArt(id));
  const heroPic = (t: number) => (t ? heroArt('#120c22').frames[0]! : silhouetteArt('hero'));
</script>

<div class="view-in">
  <div class="shead"><h1>Mastery</h1><span class="sub">Upgrades</span></div>
  <MasteryTabs />

  <section class="board">
    <header>
      <div class="title">
        <b>TROPHY BOARD</b>
        <span>Warden · {WORLDS[0]!.name}</span>
      </div>
      <div class="count">
        <b>{totals.earned}<span> / {totals.total}</span></b>
        <span>{top.name} · Lv {top.level}{ascensions ? ` · ★${ascensions}` : ''}</span>
      </div>
    </header>

    <div class="body">
      {#if true}
        {@const wt = tier(world)}
        <div class="frame wide m{wt}">
          {#if wt}<em>{label(world, wt)}</em>{/if}
          <div class="inner">
            <PixelIcon src={heroPic(wt)} scale={3} />
            <div class="cap">
              <b>{world.name}</b>
              <span>{wt ? `Every mob at ${masteryTierName(world, wt)}` : 'Wood on every mob'}</span>
            </div>
          </div>
        </div>
      {/if}

      {#each ZONES as z (z.id)}
        {@const set = masteryDef('set:' + z.id)}
        {@const st = tier(set)}
        {@const mobs = setMobs(set)}
        <div class="zhead">
          <span>{zoneLabel(z.id)}</span>
          <span class="setchip m{st}">{st ? `SET · ${masteryTierName(set, st).toUpperCase()}` : 'NO SET'}</span>
        </div>
        <!-- Zonens (på Atlas: ringens) mobs: så mange kolonner, som der er mobs, så en ring med fire eller to står på én række. -->
        <div class="grid" class:four={mobs.length > 3} style="grid-template-columns:repeat({mobs.length}, minmax(0, 1fr))">
          {#each mobs as m (m.id)}
            {@const d = masteryDef('mob:' + m.id)}
            {@const t = tier(d)}
            {@const n = masteryCount(game, d)}
            {@const open = masteryVisible(game, d)}
            <div class="frame tile m{t}">
              <div class="inner">
                <PixelIcon src={mobArt(m.id, t)} scale={3} />
                <span class="n">{n ? fmt(n) : '—'}</span>
              </div>
              <div class="plate">
                <b>{open ? m.name : '???'}</b>
                <span>{label(d, t)}</span>
              </div>
            </div>
          {/each}
        </div>
      {/each}

      <div class="two" class:one={activities.length === 1}>
        {#each activities as d (d.id)}
          {@const t = tier(d)}
          <div class="frame stat m{t}">
            {#if t}<em>{label(d, t)}</em>{/if}
            <div class="inner">
              <div>
                <b>{trophyName(d)}</b>
                <span class="pips" aria-hidden="true">
                  {#each d.thresholds as _, i (i)}<i class={i < t ? 'on m' + (i + 1) : ''}></i>{/each}
                </span>
              </div>
              <span class="big">{fmt(masteryCount(game, d))}</span>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <footer>{fmt(game.lifetime.kills)} kills · {played} played</footer>
  </section>

  {#if active.length}
    <h2>Bonuses from trophies</h2>
    <div class="chips">
      {#each active as k (k)}<span class="chip ok">{masteryBonusText(k, bonus[k])}</span>{/each}
    </div>
  {/if}
  <p class="sub">Trophies you have not earned yet stand as dark shapes. Take a screenshot of the board to share it.</p>
</div>

<style>
  .board { border: 1.5px solid var(--gold); border-radius: 14px; overflow: hidden; background: var(--bg); }
  header { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 12px 9px; border-bottom: 1px solid var(--rule); }
  .title, .count { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .count { align-items: flex-end; }
  .title b { font: 700 14px var(--f-mono); letter-spacing: .16em; color: var(--gold); white-space: nowrap; }
  .title span { font: 600 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .count b { font: 700 20px var(--f-mono); color: var(--gold); line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .count b span { font-size: 12px; color: var(--muted); }
  .count > span { font: 600 10px var(--f-mono); color: var(--ink); white-space: nowrap; }
  .body { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  footer { padding: 7px 12px 8px; border-top: 1px solid var(--rule); font: 600 10px var(--f-mono); letter-spacing: .06em; color: var(--muted); text-align: center; font-variant-numeric: tabular-nums; }

  .zhead { display: flex; justify-content: space-between; align-items: center; font: 700 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .setchip { font: 700 8px var(--f-mono); letter-spacing: .1em; color: #1a1330; background: var(--tc); border-radius: 999px; padding: 2px 7px; }
  .setchip.m0 { background: transparent; color: var(--muted); border: 1px dashed var(--rule); }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .grid.four { gap: 6px; }
  .grid.four .plate b { font-size: 10px; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .two.one { grid-template-columns: minmax(0, 1fr); }

  /* Rammen: metal med et blankt strøg, en lys kant øverst og en mørk forneden, og et mørkt felt til figuren. */
  .frame { position: relative; padding: 4px; border-radius: 9px; overflow: hidden; background: var(--tm); box-shadow: inset 0 1px 0 var(--tl), inset 0 -1px 0 var(--td), 0 0 0 1px #0e0a1f; }
  .frame.m0 { background: transparent; box-shadow: none; border: 1.5px dashed var(--rule); }
  .inner { border-radius: 5px; background: #17112b; box-shadow: inset 0 0 0 1px #0e0a1f, 0 0 0 1px var(--td); }
  .m4 > .inner { background: radial-gradient(circle at 50% 36%, #4a3a1c, #17112b 74%); }
  .m3 > .inner { background: radial-gradient(circle at 50% 36%, #2e3350, #17112b 74%); }
  .m0 > .inner { background: transparent; box-shadow: none; }

  .tile { display: flex; flex-direction: column; }
  .tile .inner { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 8px 0 5px; }
  .n { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .plate { display: flex; flex-direction: column; align-items: center; padding: 4px 2px 2px; }
  .plate b { font: 700 11px var(--f-mono); color: #1a1330; }
  .plate span { font: 700 8px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: #1a1330; opacity: .7; }
  .m0 .plate b { color: var(--muted); }
  .m0 .plate span { color: var(--muted); opacity: 1; }

  em { position: absolute; top: 0; right: 0; z-index: 1; font: 700 8px var(--f-mono); font-style: normal; letter-spacing: .1em; text-transform: uppercase; color: #1a1330; background: var(--tm); padding: 4px 10px 3px; border-bottom-left-radius: 7px; white-space: nowrap; }
  .wide .inner { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 12px; padding: 4px 12px 4px 8px; }
  .cap { display: flex; flex-direction: column; min-width: 0; }
  .cap b { font: 700 13px var(--f-mono); }
  .cap span { font: 600 10px var(--f-mono); color: var(--muted); }
  .m0 .cap b { color: var(--muted); }
  .stat .inner { display: flex; justify-content: space-between; align-items: flex-end; gap: 8px; padding: 8px 9px 7px; }
  .stat b { display: block; font: 700 11px var(--f-mono); margin-bottom: 4px; }
  .m0.stat b { color: var(--muted); }
  .big { font: 700 15px var(--f-mono); color: var(--tc); font-variant-numeric: tabular-nums; line-height: 1; }
  .pips { display: inline-flex; gap: 3px; }
  .pips i { width: 8px; height: 8px; border-radius: 2px; background: var(--rule); }
  .pips i.on { background: var(--tc); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
</style>
