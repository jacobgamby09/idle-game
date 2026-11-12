<script lang="ts">
  // Ascension for én helt ad gangen: portræt, Ascend-knappen (holdes inde), Essence og traits.
  // Reglerne ligger i src/core/ascension.ts. Her er kun visning og følelse.
  import { onMount } from 'svelte';
  import {
    ASCENSION_UNLOCK_LEVEL, CRIT, ESSENCE, TRAITS, ascend, ascendGain, bossDef, buyTrait, canAscend, canBuyTrait, essenceFor, fmt, mobDef,
    traitCost, traitMaxed, xpBoost, zoneDef, type GameEvent, type TraitDef,
  } from '../core/index';
  import HeroSwitch from './HeroSwitch.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import { essenceIcon, starIcon, traitIcon } from './art/sprites';
  import { burstPortrait, drawPortrait, newPortraitFx, stepPortrait } from './ascension/portrait';
  import { emit, game, onFrame, ui } from './game.svelte';
  import { pulse } from './pulse';
  import { toast } from './toasts.svelte';

  /** Sekunder, knappen skal holdes inde. */
  const HOLD = 1.1;
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Det første level, hvor en ascension giver Essence. */
  const FIRST = ASCENSION_UNLOCK_LEVEL;

  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  const a = $derived(hero.ascension);
  const gain = $derived(ascendGain(hero, game));
  const ready = $derived(canAscend(hero));
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  const mob = $derived(mobDef(hero.target));
  const zoneId = $derived(inBoss ? bossDef(hero.fight.boss!).zone : mob.zone);
  const boostNow = $derived(xpBoost(hero) - 1);
  const boostAfter = $derived(boostNow + ESSENCE.xpPerEssence * gain);
  const pct = (x: number) => `+${Math.round(x * 100)}%`;

  /** Hvad en trait giver med n upgrades, fx "+30% Damage". */
  function effect(t: TraitDef, n: number): string {
    if (t.id === 'haste') return `+${(t.step * n).toFixed(2)}/s`;
    // Ferocity vises som det, et crit ganger slaget med.
    if (t.id === 'ferocity') return `×${(CRIT.mult + t.step * n).toFixed(1)}`;
    return `+${Math.round(t.step * n * 100)}%`;
  }
  const UNIT: Record<string, string> = { might: 'Damage', vigor: 'Health', haste: 'attack speed', fortune: 'loot chance', precision: 'crit chance', ferocity: 'crit damage' };

  // ---------- knappen, der holdes inde ----------
  let charge = $state(0);
  let holding = $state(false);
  let confirming = $state(false);
  let banner = $state<{ gain: number; count: number } | null>(null);
  let bannerT = 0;
  // Tallene tæller op efter en ascension i stedet for at springe.
  let shownEssence = $state(0);
  let shownBoost = $state(0);
  let lastBought = $state('');

  const fx = newPortraitFx();
  let canvas: HTMLCanvasElement;
  let essenceCell: HTMLElement | undefined = $state();

  function doAscend() {
    const h = hero, ev: GameEvent[] = [], g = ascend(game, h, ev);
    if (!g) return;
    ev.forEach(emit);
    confirming = false;
    emit({ t: 'ascend', hero: h.id, essence: g, count: h.ascension.count });
    burstPortrait(fx);
    banner = { gain: g, count: h.ascension.count };
    bannerT = 2.4;
    pulse(essenceCell, 'gain', [{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    if (calm) toast(`<b>${h.name}</b> ascended · +${fmt(g)} Essence`);
  }

  const press = () => { if (!ready) return; if (calm) confirming = true; else holding = true; };
  const release = () => { holding = false; };
  function key(e: KeyboardEvent, down: boolean) {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!down) release();
    else if (!e.repeat) press();
  }

  function buy(t: TraitDef, card: HTMLElement) {
    if (!buyTrait(hero, t.id)) return;
    lastBought = `${t.id}:${hero.ascension.traits[t.id]}`;
    pulse(card, 'buy', [{ boxShadow: '0 0 0 3px var(--essence)' }, { boxShadow: '0 0 0 10px transparent' }], { duration: 500, easing: 'ease-out' });
  }

  onMount(() => {
    shownEssence = hero.ascension.essence;
    shownBoost = xpBoost(hero) - 1;
    return onFrame((_dt, real) => {
      if (holding && ready) {
        charge = Math.min(1, charge + real / HOLD);
        if (charge >= 1) { holding = false; charge = 0; doAscend(); }
      } else {
        holding = false;
        if (charge > 0) charge = Math.max(0, charge - real * 3);
      }
      stepPortrait(fx, real, charge, calm);
      drawPortrait(canvas, zoneId, hero.ascension.count, fx, charge);

      const k = Math.min(1, real * 6), e = hero.ascension.essence, b = xpBoost(hero) - 1;
      shownEssence = Math.abs(e - shownEssence) < .5 ? e : shownEssence + (e - shownEssence) * k;
      shownBoost = Math.abs(b - shownBoost) < .005 ? b : shownBoost + (b - shownBoost) * k;
      if (banner && (bannerT -= real) <= 0) banner = null;
    });
  });
</script>

<div class="view-in">
  <div class="shead"><h1>Ascension</h1><span class="sub">This Prestige</span></div>
  <HeroSwitch />

  <section class="card stage">
    <canvas bind:this={canvas} aria-label="{hero.name}, ascended {a.count} time{a.count === 1 ? '' : 's'}"></canvas>
    {#if banner}
      <div class="banner" role="status">
        <b>ASCENDED</b>
        <span><PixelIcon src={essenceIcon()} /> +{fmt(banner.gain)} Essence</span>
      </div>
    {/if}
    <div class="who">
      <span class="name">{hero.name}</span>
      <span class="chip">Lv {hero.level}</span>
      <span class="count"><PixelIcon src={starIcon()} /> {a.count}</span>
    </div>
  </section>

  <section class="card asc" class:ready>
    <div class="top">
      <small>Ascend now</small>
      <b class="gain" class:none={gain < 1}><PixelIcon src={essenceIcon()} scale={3} /> +{fmt(gain)}</b>
    </div>

    {#if gain >= 1}
      <p class="wait">Waiting pays: Lv {hero.level + 1} gives <b>+{fmt(essenceFor(hero.level + 1))}</b>, Lv {hero.level + 2} gives <b>+{fmt(essenceFor(hero.level + 2))}</b>.</p>
      <div class="delta">
        <span>Level</span><b>{hero.level}</b><i>→</i><b class="to">1</b>
        <span>Essence</span><b>{fmt(a.essence)}</b><i>→</i><b class="to up">{fmt(a.essence + gain)}</b>
        <span>XP boost</span><b>{pct(boostNow)}</b><i>→</i><b class="to up">{pct(boostAfter)}</b>
      </div>
    {:else}
      <p class="wait">Reach <b>Lv {FIRST}</b> to earn Essence. The higher the level, the more each one gives.</p>
      <div class="meter xp"><i style="width:{Math.min(100, (hero.level / FIRST) * 100)}%"></i></div>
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
          {:else if !ready}Not enough levels yet
          {:else if holding}Keep holding…
          {:else if calm}Ascend {hero.name}
          {:else}Hold to ascend{/if}
        </span>
      </button>
    {/if}
    <p class="sub">{hero.name} starts over at Lv 1 and keeps fighting in {zoneDef(zoneId).name}. Gear, zones and bosses stay.</p>
  </section>

  <div class="tiles">
    <div class="tile" bind:this={essenceCell}>
      <small>Essence</small>
      <b class="ess"><PixelIcon src={essenceIcon()} /> {fmt(Math.round(shownEssence))}</b>
    </div>
    <div class="tile">
      <small>Earned</small>
      <b>{fmt(a.earned)}</b>
    </div>
    <div class="tile">
      <small>XP boost</small>
      <b class="xpb">{pct(shownBoost)}</b>
    </div>
  </div>
  <p class="sub">Every Essence {hero.name} has earned adds +{Math.round(ESSENCE.xpPerEssence * 100)}% XP, even after it is spent.</p>

  <h2>Traits</h2>
  {#each TRAITS as t (t.id)}
    {@const n = a.traits[t.id]}
    {@const maxed = traitMaxed(hero, t.id)}
    {@const cost = traitCost(hero, t.id)}
    {@const can = canBuyTrait(hero, t.id)}
    <section class="card trait" class:can class:maxed>
      <span class="ticon"><PixelIcon src={traitIcon(t.id)} scale={3} /></span>
      <div class="tmain">
        <div class="trow">
          <b class="tname">{t.name}</b>
          <span class="pips" aria-label="{n} of {t.max} upgrades">
            {#each { length: t.max } as _, i (i)}
              <i class:on={i < n} class:new={lastBought === `${t.id}:${i + 1}`}></i>
            {/each}
          </span>
        </div>
        <span class="teff">
          <b>{effect(t, n)}</b>
          {#if !maxed}<i>→</i><b class="next">{effect(t, n + 1)}</b>{/if}
          {UNIT[t.id]}
        </span>
      </div>
      {#if maxed}
        <span class="max">MAX</span>
      {:else}
        <button type="button" class="btn sm buy" class:primary={can} disabled={!can}
          aria-label="Upgrade {t.name} for {cost} Essence"
          onclick={e => buy(t, (e.currentTarget as HTMLElement).closest('.trait') as HTMLElement)}>
          <PixelIcon src={essenceIcon()} /> {fmt(cost)}
        </button>
      {/if}
    </section>
  {/each}
  <p class="sub">Traits and Essence belong to {hero.name}. Every trait can be maxed, so no choice is ever wrong. Ascension resets on Prestige.</p>
</div>

<style>
  /* portræt */
  .stage { position: relative; overflow: hidden; }
  .stage canvas { display: block; width: 100%; height: 144px; }
  .who { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-top: 1.5px solid var(--ink); }
  .name { font: 700 16px var(--f-mono); }
  .count { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font: 700 14px var(--f-mono); color: var(--gold); }
  .banner { position: absolute; left: 0; right: 0; top: 0; height: 144px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 2px; padding-bottom: 10px; pointer-events: none; text-shadow: 0 2px 0 var(--bg), 0 -2px 0 var(--bg), 2px 0 0 var(--bg), -2px 0 0 var(--bg); animation: rise .35s ease-out; }
  .banner b { font: 700 18px var(--f-mono); letter-spacing: .14em; color: #ffffff; }
  .banner span { display: inline-flex; align-items: center; gap: 6px; font: 700 13px var(--f-mono); color: var(--essence); }
  @keyframes rise { from { transform: translateY(14px); opacity: 0; } to { transform: none; opacity: 1; } }

  /* ascend */
  .asc { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .asc.ready { border-color: var(--essence); }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .top small { font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .gain { display: inline-flex; align-items: center; gap: 8px; font: 700 26px var(--f-mono); color: var(--essence); font-variant-numeric: tabular-nums; }
  .gain.none { color: var(--muted); }
  .wait { margin: 0; font-size: 13px; color: var(--muted); text-wrap: pretty; }
  .wait b { color: var(--ink); font-family: var(--f-mono); font-size: 12px; }
  .delta { display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; gap: 5px 10px; align-items: baseline; font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; border-top: 1px solid var(--rule); padding-top: 10px; }
  .delta span { color: var(--muted); font-weight: 500; }
  .delta b { text-align: right; }
  .delta i { font-style: normal; color: var(--muted); }
  .delta .to { text-align: left; min-width: 52px; }
  .delta .up { color: var(--essence); }

  .hold { position: relative; overflow: hidden; height: 52px; border-radius: 10px; border: 1.5px solid var(--essence); background: var(--essence-soft); color: var(--ink); font: 700 14px var(--f-mono); letter-spacing: .06em; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .hold > i { position: absolute; inset: 0 auto 0 0; background: var(--essence); opacity: .55; }
  .hold > span { position: relative; color: #ffffff; text-shadow: 0 1px 0 #0d1a26, 0 -1px 0 #0d1a26, 1px 0 0 #0d1a26, -1px 0 0 #0d1a26; }
  .hold.holding { border-color: #ffffff; }
  .hold:disabled { border-color: var(--rule); background: transparent; cursor: not-allowed; }
  .hold:disabled > span { color: var(--muted); text-shadow: none; }
  .confirm { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }

  /* tal */
  .tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .tile { background: var(--surface); border: 1px solid var(--rule); border-radius: 12px; padding: 9px 10px; min-width: 0; }
  .tile small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .tile b { display: flex; align-items: center; gap: 6px; font: 700 16px var(--f-mono); font-variant-numeric: tabular-nums; }
  .ess { color: var(--essence); }
  .xpb { color: var(--hero); }

  /* traits */
  .trait { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 12px; border: 1px solid var(--rule); }
  .trait.can { border: 1.5px solid var(--essence); }
  .ticon { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 10px; background: var(--bg); border: 1px solid var(--rule); }
  .tmain { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .trow { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .tname { font: 700 14px var(--f-mono); }
  .pips { display: inline-flex; gap: 3px; }
  .pips i { width: 8px; height: 8px; border-radius: 2px; background: var(--rule); }
  .pips i.on { background: var(--essence); }
  .pips i.new { animation: pop .45s ease-out; }
  @keyframes pop { 0% { transform: scale(2.4); background: #ffffff; } 100% { transform: scale(1); } }
  .teff { font: 500 12px var(--f-mono); color: var(--muted); }
  .teff b { color: var(--ink); font-weight: 700; }
  .teff i { font-style: normal; margin: 0 4px; }
  .teff .next { color: var(--essence); }
  .buy { display: inline-flex; align-items: center; gap: 6px; font: 700 13px var(--f-mono); padding: 8px 10px; min-width: 62px; justify-content: center; }
  .buy.primary { background: var(--essence); border-color: var(--essence); color: #0d1a26; }
  .max { font: 700 12px var(--f-mono); letter-spacing: .12em; color: var(--gold); padding: 0 6px; }

  @media (prefers-reduced-motion: reduce) {
    .banner, .pips i.new { animation: none; }
  }
</style>
