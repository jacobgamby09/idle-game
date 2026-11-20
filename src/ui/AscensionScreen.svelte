<script lang="ts">
  // Ascension: én helt ad gangen. Heltens egen multiplier, kravet til den næste, Ascend-knappen (holdes inde) og heltens breakpoints.
  // Reglerne ligger i src/core/ascension.ts. Her er kun visning og følelse.
  import { onMount } from 'svelte';
  import {
    BREAKPOINTS, ascend, ascendReq, ascensionPowerAt, bossDef, canAscend, homeMob, mobDef, pointsSpent, xpBoostAt, type GameEvent,
  } from '../core/index';
  import HeroSwitch from './HeroSwitch.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import { essenceIcon } from './art/sprites';
  import { burstPortrait, drawPortrait, newPortraitFx, stepPortrait } from './ascension/portrait';
  import { emit, game, onFrame, ui } from './game.svelte';
  import { pulse } from './pulse';
  import { toast } from './toasts.svelte';

  /** Sekunder, knappen skal holdes inde. */
  const HOLD = 1.1;
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  const level = $derived(hero.ascensions);
  const need = $derived(ascendReq(hero));
  const ready = $derived(canAscend(hero));
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  const mob = $derived(mobDef(hero.target));
  const zoneId = $derived(inBoss ? bossDef(hero.fight.boss!).zone : mob.zone);
  const home = $derived(mobDef(homeMob(hero)));
  const xp = (a: number) => `×${xpBoostAt(a).toFixed(2)}`;
  const power = (a: number) => `+${Math.round(ascensionPowerAt(a) * 100)}%`;

  // ---------- knappen, der holdes inde ----------
  let charge = $state(0);
  let holding = $state(false);
  let confirming = $state(false);
  let banner = $state<number | null>(null);
  let bannerT = 0;

  const fx = newPortraitFx();
  let canvas: HTMLCanvasElement;
  let panel: HTMLElement | undefined = $state();

  function doAscend() {
    const h = hero, ev: GameEvent[] = [];
    if (!ascend(game, h, ev)) return;
    ev.forEach(emit);
    confirming = false;
    emit({ t: 'ascend', hero: h.id, level: h.ascensions });
    burstPortrait(fx);
    banner = h.ascensions;
    bannerT = 2.4;
    pulse(panel, 'gain', [{ boxShadow: '0 0 0 3px var(--essence)' }, { boxShadow: '0 0 0 12px transparent' }], { duration: 520, easing: 'ease-out' });
    if (calm) toast(`<b>Ascension ${h.ascensions}</b> · ${h.name} starts over at Lv 1`);
    for (const b of BREAKPOINTS) if (b.at === h.ascensions) toast(`<b>${b.name}</b> · ${h.name} · ${b.desc}`, 7000);
  }

  const press = () => { if (!ready) return; if (calm) confirming = true; else holding = true; };
  const release = () => { holding = false; };
  function key(e: KeyboardEvent, down: boolean) {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!down) release();
    else if (!e.repeat) press();
  }

  onMount(() => onFrame((_dt, real) => {
    if (holding && ready) {
      charge = Math.min(1, charge + real / HOLD);
      if (charge >= 1) { holding = false; charge = 0; doAscend(); }
    } else {
      holding = false;
      if (charge > 0) charge = Math.max(0, charge - real * 3);
    }
    stepPortrait(fx, real, charge, calm);
    drawPortrait(canvas, zoneId, hero.ascensions, fx, charge, game.heroes.indexOf(hero));
    if (banner !== null && (bannerT -= real) <= 0) banner = null;
  }));
</script>

<div class="view-in">
  <div class="shead"><h1>Ascension</h1><span class="sub">{game.heroes.length > 1 ? 'Each hero has its own' : 'This Prestige'}</span></div>

  <HeroSwitch />

  <section class="card asc" bind:this={panel}>
    <div class="big">
      <b><PixelIcon src={essenceIcon()} scale={3} /> Ascension {level}</b>
      <span>Next needs Lv {need}</span>
    </div>
    <div class="mults">
      <div class="mult"><small>XP</small><b>{xp(level)}</b><em>→ {xp(level + 1)}</em></div>
      <div class="mult"><small>Damage and Health</small><b>{power(level)}</b><em>→ {power(level + 1)}</em></div>
    </div>
    <p class="sub">Every ascension raises these for {hero.name}. Each one needs a higher level than the last.</p>
  </section>

  <section class="card stage">
    <canvas bind:this={canvas} aria-label="{hero.name}, ascended {hero.ascensions} time{hero.ascensions === 1 ? '' : 's'}"></canvas>
    {#if banner !== null}
      <div class="banner" role="status">
        <b>ASCENSION {banner}</b>
        <span>XP {xp(banner)} · {power(banner)} Damage and Health</span>
      </div>
    {/if}
    <div class="who">
      <span class="name">{hero.name}</span>
      <span class="chip">Lv {hero.level} / {need}</span>
    </div>
    <div class="meter ess"><i style="width:{Math.min(100, ((hero.level - 1) / (need - 1)) * 100)}%"></i></div>
  </section>

  <section class="card go" class:ready>
    {#if ready}
      <div class="delta">
        <span>Level</span><b>{hero.level}</b><i>→</i><b class="to">1</b>
        <span>Skill points</span><b>{pointsSpent(hero)} placed</b><i>→</i><b class="to">place again</b>
        <span>Fights</span><b>{mob.name}</b><i>→</i><b class="to">{home.name}</b>
        <span>XP</span><b>{xp(level)}</b><i>→</i><b class="to up">{xp(level + 1)}</b>
      </div>
    {:else}
      <p class="wait">{hero.name} can ascend at <b>Lv {need}</b>. {need - hero.level} {need - hero.level === 1 ? 'level' : 'levels'} to go.</p>
    {/if}

    {#if confirming}
      <div class="confirm">
        <button type="button" class="btn primary" onclick={doAscend}>Reset to Lv 1</button>
        <button type="button" class="btn" onclick={() => (confirming = false)}>Cancel</button>
      </div>
    {:else}
      <button type="button" class="hold" class:holding disabled={!ready}
        onpointerdown={press} onpointerup={release} onpointercancel={release} onpointerleave={release}
        onkeydown={e => key(e, true)} onkeyup={e => key(e, false)} onblur={release}
        oncontextmenu={e => e.preventDefault()}>
        <i style="width:{charge * 100}%"></i>
        <span>
          {#if inBoss}Finish the boss attempt first
          {:else if !ready}Reach Lv {need} first
          {:else if holding}Keep holding…
          {:else if calm}Ascend {hero.name}
          {:else}Hold to ascend{/if}
        </span>
      </button>
    {/if}
    <p class="sub">{hero.name} starts over at Lv 1 on {home.name} and gets every skill point back to place again. Gear, zones and your other heroes stay.</p>
  </section>

  <div class="sec"><h2>Breakpoints</h2><span class="sub">Unlocked by {hero.name}'s ascension</span></div>
  {#each BREAKPOINTS as b (b.at + b.name)}
    <div class="brk" class:todo={level < b.at}>
      <span class="at">{b.at}</span>
      <div><b>{b.name}</b><span>{b.desc}</span></div>
      {#if level >= b.at}<span class="chip ok">Open</span>{/if}
    </div>
  {/each}
  <p class="sub">Ascension resets on Prestige.</p>
</div>

<style>
  /* heltens multiplier */
  .asc { padding: 14px 12px; display: flex; flex-direction: column; gap: 10px; border-color: var(--essence); }
  .big { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .big b { display: inline-flex; align-items: center; gap: 8px; font: 700 20px var(--f-mono); color: var(--essence); }
  .big span { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; }
  .mults { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .mult { background: var(--bg); border: 1px solid var(--rule); border-radius: 10px; padding: 8px 10px; min-width: 0; }
  .mult small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .mult b { font: 700 15px var(--f-mono); font-variant-numeric: tabular-nums; }
  .mult em { font: 600 11px var(--f-mono); font-style: normal; color: var(--hero); margin-left: 6px; white-space: nowrap; }

  /* portræt */
  .stage { position: relative; overflow: hidden; }
  .stage canvas { display: block; width: 100%; height: 144px; }
  .who { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-top: 1.5px solid var(--ink); }
  .name { font: 700 16px var(--f-mono); }
  .stage .meter { border-radius: 0; }
  .meter.ess > i { background: var(--essence); }
  .banner { position: absolute; left: 0; right: 0; top: 0; height: 144px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 2px; padding-bottom: 10px; pointer-events: none; text-shadow: 0 2px 0 var(--bg), 0 -2px 0 var(--bg), 2px 0 0 var(--bg), -2px 0 0 var(--bg); animation: rise .35s ease-out; }
  .banner b { font: 700 18px var(--f-mono); letter-spacing: .14em; color: #ffffff; }
  .banner span { font: 700 12px var(--f-mono); color: var(--essence); }
  @keyframes rise { from { transform: translateY(14px); opacity: 0; } to { transform: none; opacity: 1; } }

  /* ascend */
  .go { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .go.ready { border-color: var(--essence); }
  .wait { margin: 0; font-size: 13px; color: var(--muted); text-wrap: pretty; }
  .wait b { color: var(--ink); font-family: var(--f-mono); font-size: 12px; }
  .delta { display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; gap: 5px 10px; align-items: baseline; font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .delta span { color: var(--muted); font-weight: 500; }
  .delta b { text-align: right; }
  .delta i { font-style: normal; color: var(--muted); }
  .delta .to { text-align: left; min-width: 84px; }
  .delta .up { color: var(--essence); }

  .hold { position: relative; overflow: hidden; height: 52px; border-radius: 10px; border: 1.5px solid var(--essence); background: var(--essence-soft); color: var(--ink); font: 700 14px var(--f-mono); letter-spacing: .06em; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .hold > i { position: absolute; inset: 0 auto 0 0; background: var(--essence); opacity: .55; }
  .hold > span { position: relative; color: #ffffff; text-shadow: 0 1px 0 #0d1a26, 0 -1px 0 #0d1a26, 1px 0 0 #0d1a26, -1px 0 0 #0d1a26; }
  .hold.holding { border-color: #ffffff; }
  .hold:disabled { border-color: var(--rule); background: transparent; cursor: not-allowed; }
  .hold:disabled > span { color: var(--muted); text-shadow: none; }
  .confirm { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }

  /* breakpoints */
  .sec { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .sec h2 { margin: 0; }
  .brk { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 9px 12px; border: 1px solid var(--rule); border-radius: 12px; background: var(--surface); }
  .at { font: 700 11px var(--f-mono); color: var(--essence); width: 26px; height: 26px; display: grid; place-items: center; border: 1.5px solid currentColor; border-radius: 50%; }
  .brk b { font: 700 12px var(--f-mono); display: block; }
  .brk div span { font-size: 12px; color: var(--muted); }
  .brk.todo { background: transparent; border-style: dashed; }
  .brk.todo .at { color: var(--muted); }

  @media (prefers-reduced-motion: reduce) { .banner { animation: none; } }
</style>
