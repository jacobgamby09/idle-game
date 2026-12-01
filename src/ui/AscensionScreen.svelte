<script lang="ts">
  // Ascension: én helt ad gangen. Hvor mange gange helten har ascendet, vejen mod dens loft for level, Ascend-knappen (holdes inde),
  // stjernen, der skal sættes bagefter, og heltens breakpoints.
  // Skærmen viser kun de tal, der vokser (XP og Damage og Health), og en kort liste over det, der nulstilles (Jacobs ønske 21. nov. 2026).
  // Reglerne ligger i src/core/ascension.ts. Her er kun visning og følelse.
  import { onMount } from 'svelte';
  import {
    BREAKPOINTS, LOOP2, totalAscensions, ascend, ascensionPowerAt, atCap, bossDef, canAscend, homeMob, levelCap, mobDef, slotOpen, xpBoostAt, xpToNext, type GameEvent,
  } from '../core/index';
  import HeroSwitch from './HeroSwitch.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import StarPicker from './StarPicker.svelte';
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
  const after = $derived(level + 1);
  /** Heltens loft for level nu og efter en ascension. Ved loftet kan den ascende. */
  const cap = $derived(levelCap(level));
  const capAfter = $derived(levelCap(level + 1));
  const capped = $derived(atCap(hero));
  /** Vejen mod loftet, målt i levels (med det, helten har af XP mod det næste). */
  const pct = $derived(capped ? 100 : Math.min(100, ((hero.level - 1 + hero.xp / xpToNext(hero.level)) / (cap - 1)) * 100));
  const ready = $derived(canAscend(hero));
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  const mob = $derived(mobDef(hero.target));
  const zoneId = $derived(inBoss ? bossDef(hero.fight.boss!).zone : mob.zone);
  const home = $derived(mobDef(homeMob(hero)));
  const xp = (a: number) => `×${xpBoostAt(a).toFixed(2)}`;
  const power = (a: number) => `×${ascensionPowerAt(a).toFixed(2)}`;
  /** Det, ascension ganger op. Armor kommer med, når Shield er åben, så et nyt spil ikke ser et ord, det ikke kender. */
  const powerName = $derived(slotOpen(game, 'shield') ? 'Damage, Health, Armor' : 'Damage and Health');
  /** Det, en ascension nulstiller. Nye ting føjes til listen, når de kommer. */
  const RESETS = ['Level', 'Skill points'];
  /** Total Ascensions (Core Loop 2.0): alle heltes ascensions tilsammen løfter hele kontoen. */
  const total = $derived(totalAscensions(game));
  const share = (n: number, per: number) => `+${Math.round(n * per * 100)}%`;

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
    const h = hero, ev: GameEvent[] = [], was = h.ascensions;
    if (!ascend(game, h, ev)) return;
    ev.forEach(emit);
    confirming = false;
    emit({ t: 'ascend', hero: h.id, level: h.ascensions });
    burstPortrait(fx);
    banner = h.ascensions;
    bannerT = 2.4;
    pulse(panel, 'gain', [{ boxShadow: '0 0 0 3px var(--essence)' }, { boxShadow: '0 0 0 12px transparent' }], { duration: 520, easing: 'ease-out' });
    if (calm) toast(`<b>Ascension ${h.ascensions}</b> · ${h.name} starts over at Lv 1`);
    for (const b of BREAKPOINTS) if (b.at > was && b.at <= h.ascensions) toast(`<b>${b.name}</b> · ${h.name} · ${b.desc}`, 7000);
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
  <div class="shead"><h1>Ascension</h1>{#if game.heroes.length > 1}<span class="sub">Each hero has its own</span>{/if}</div>

  <HeroSwitch />

  <section class="card asc" bind:this={panel}>
    <div class="big">
      <b><PixelIcon src={essenceIcon()} scale={3} /><span>Ascension {level}{#if capped}&nbsp;<em>→ {after}</em>{/if}</span></b>
      <span class="side" class:wait={!capped}>{capped ? 'Ready' : `Lv ${hero.level}/${cap}`}</span>
    </div>
    <div class="mults">
      <div class="mult"><small>XP</small><b>{xp(level)}</b><em>→ {xp(after)}</em></div>
      <div class="mult"><small>{powerName}</small><b>{power(level)}</b><em>→ {power(after)}</em></div>
    </div>
    {#if LOOP2.on}
      <!-- Total Ascensions er kontoens: hver ascension, uanset helt, giver alle helte styrke og gør minen hurtigere. -->
      <div class="ta">
        <span><small>Total Ascensions</small><b>{total}{#if capped}<em>→ {total + 1}</em>{/if}</b></span>
        <span><small>All heroes</small><b>{share(total, LOOP2.ta.power)}{#if capped}<em>→ {share(total + 1, LOOP2.ta.power)}</em>{/if}</b></span>
        <span><small>Mining</small><b>{share(total, LOOP2.ta.mining)}{#if capped}<em>→ {share(total + 1, LOOP2.ta.mining)}</em>{/if}</b></span>
      </div>
    {/if}
    <div class="gain">
      <span class="chip">Level cap {cap} <em>→ {capAfter}</em></span>
      <span class="chip star">+1 ★ to place</span>
    </div>
    <p class="sub">A hero stops at its level cap. Ascend there to raise it.</p>
  </section>

  <section class="card stage">
    <canvas bind:this={canvas} aria-label="{hero.name}, ascension level {hero.ascensions}"></canvas>
    {#if banner !== null}
      <div class="banner" role="status">
        <b>ASCENSION {banner}</b>
        <span>XP {xp(banner)} · {powerName} {power(banner)}</span>
      </div>
    {/if}
    <div class="who">
      <span class="name">{hero.name}</span>
      <span class="chip" title="{hero.name} can ascend at the level cap">Lv {hero.level}/{cap}</span>
    </div>
    <div class="meter ess"><i style="width:{pct}%"></i></div>
  </section>

  <StarPicker index={game.heroes.indexOf(hero)} />

  <section class="card go" class:ready>
    <div class="resets">
      <small>Resets</small>
      {#each RESETS as r (r)}<span class="chip">{r}</span>{/each}
    </div>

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
          {:else if hero.fight.mode === 'dungeon'}Finish the attempt first
          {:else if hero.fight.mode === 'mine'}Call {hero.name} back from the mine first
          {:else if !ready}Reach Lv {cap} first
          {:else if holding}Keep holding…
          {:else if calm}Ascend {hero.name}
          {:else}Hold to ascend{/if}
        </span>
      </button>
    {/if}
    <p class="sub">{hero.name} starts over on {home.name}. Everything else stays.</p>
  </section>

  <div class="sec"><h2>Breakpoints</h2><span class="sub">Unlocked by {hero.name}'s ascensions</span></div>
  <div class="brk">
    <span class="at">★</span>
    <div><b>Every ascension</b><span>A star for one skill, a higher level cap, more XP and more {powerName}</span></div>
  </div>
  {#each BREAKPOINTS as b (b.at + b.name)}
    <div class="brk" class:todo={level < b.at}>
      <span class="at">{b.at}</span>
      <div><b>{b.name}</b><span>{b.desc}</span></div>
      {#if level >= b.at}<span class="chip ok">Open</span>{/if}
    </div>
  {/each}
</div>

<style>
  /* heltens multiplier */
  .asc { padding: 14px 12px; display: flex; flex-direction: column; gap: 10px; border-color: var(--essence); }
  .big { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 10px; }
  .big b { display: inline-flex; align-items: center; gap: 8px; font: 700 20px var(--f-mono); color: var(--essence); white-space: nowrap; }
  .big b em { font-style: normal; color: var(--ink); }
  .big .side { font: 700 11px var(--f-mono); color: var(--essence); white-space: nowrap; }
  .big .side.wait { color: var(--muted); }
  .gain { display: flex; flex-wrap: wrap; gap: 6px; }
  .gain .chip em { font-style: normal; color: var(--hero); }
  .gain .chip.star { color: var(--gold); border-color: currentColor; }
  /* XP-feltet er kun så bredt som sine tal, så "Damage, Health, Armor" kan stå på én linje på en smal telefon. */
  .mults { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; }
  .ta { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; border-top: 1px solid var(--rule); padding-top: 10px; }
  .ta span { min-width: 0; }
  .ta small { display: block; font: 600 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ta b { font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--essence); }
  .ta em { font: 600 10px var(--f-mono); font-style: normal; color: var(--hero); margin-left: 5px; white-space: nowrap; }
  .mult { background: var(--bg); border: 1px solid var(--rule); border-radius: 10px; padding: 8px; min-width: 0; }
  .mult small { display: block; font: 600 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
  .resets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .resets small { font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); margin-right: 2px; }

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
