<script lang="ts">
  import { onMount } from 'svelte';
  import { ABILITIES, ABILITY, RUNS, runLevel, runStart, abilitiesUnlocked, abilityLevel, abilitySlots, activeSet, cooldownSpeed, slotsOf, type AbilityId, ascensionUnlocked, atCap, bossDef, canAscend, dungeonFoe, floorRooms, fmt, leaveDelve, leaveDungeon, zdDef, zdRoomCount, abilityMaxLevel, DEPTHS, MINE, isVein, leaveMine, mineBossDef, parseVein, levelCap, pointsToPlace, starsFree, isChestEnemy, isMountEnemy, isRareKind, mobDef, mountDef, xpMult, xpToNext, zoneDef, type GameEvent } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { emit, game, go, onFrame, save, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { ABILITY_DESC, ABILITY_ICON, abilityText, xpEffect } from '../labels';
  import { pulse } from '../pulse';
  import { drawLane } from './lane';
  import { signals } from './signals.svelte';

  let { index }: { index: number } = $props();

  const hero = $derived(game.heroes[index]!);
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  /** Det floor, helten står på i Endless Dungeon, eller null uden for den. */
  const floor = $derived(hero.fight.mode === 'dungeon' && (hero.fight.floor > 0 || hero.fight.delve) ? dungeonFoe(hero.fight) : null);
  /** Zone Dungeonen, helten er i (et run på Auto-Repeat kører her på kortet), eller null. */
  const delve = $derived(hero.fight.delve ? zdDef(hero.fight.delve) : null);
  const mob = $derived(mobDef(hero.target));
  /**
   * Minen (Core Loop 2.0): helten hakker på årer på en dybde, eller er i gang med et forsøg mod dybdens Mine Boss
   * (først barrikadens årer, så bossen selv). `vein` er åren i banen eller på vej ind.
   */
  const mining = $derived(hero.fight.mode === 'mine');
  const mineBoss = $derived(mining && hero.fight.boss ? mineBossDef(hero.fight.boss) : null);
  const depth = $derived(mining ? DEPTHS[Math.max(1, mineBoss ? mineBoss.depth : hero.mine) - 1]! : null);
  const vein = $derived.by(() => {
    const f = hero.fight, id = f.enemy && isVein(f.enemy.id) ? f.enemy.id : f.next && isVein(f.next) ? f.next : null;
    return mining && id ? parseVein(id) : null;
  });
  /** Et særligt møde (et vildt mount eller en kiste), der er på vej ind i banen eller står foran helten. */
  const wild = $derived.by(() => {
    const f = hero.fight, id = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.mode === 'farm' ? f.next : null;
    if (!id || isRareKind(id)) return null;
    return isMountEnemy(id) ? `${mountDef(id).name} · rare` : 'Chest';
  });
  /** Mobben er en Elite eller en Golden Mob: på vej ind i banen eller i kamp. */
  const rare = $derived.by(() => {
    const f = hero.fight;
    return f.mode !== 'farm' ? null : f.enemy?.rare ?? (isRareKind(f.next) ? f.next : null);
  });
  const zone = $derived(zoneDef(inBoss ? bossDef(hero.fight.boss!).zone : mob.zone));
  /** Ved loftet for level stiger helten ikke mere: bjælken står fuld, til den ascender. */
  const capped = $derived(atCap(hero));
  const xpPct = $derived(capped ? 100 : Math.min(100, (hero.xp / xpToNext(hero.level)) * 100));
  /** Hvad level-forskellen til mobben gør ved heltens XP ("+40% XP" eller "−40% XP"). Det står ved mobben og er signalet om, at helten er vokset fra den. */
  const xm = $derived(inBoss || floor || mining ? 1 : xpMult(hero.level, mob.level));
  const xpNote = $derived(xpEffect(xm));
  /**
   * 20-mobs runs: trinnet i runnet (1 til 20), mobbens level på det trin, det bedste trin, helten er nået til på mobben, og Vanguards skjold.
   * null, når helten ikke farmer en mob (boss, Dungeon eller mine).
   */
  const run = $derived.by(() => {
    const f = hero.fight;
    if (!RUNS.on || f.mode !== 'farm') return null;
    const step = f.run || runStart(game, hero.target), cleared = (game.runs.clears[hero.target] ?? 0) > 0;
    return { step, lv: runLevel(step), cleared, best: cleared ? RUNS.len : game.runs.best[hero.target] ?? 0, shield: f.phase === 'dead' ? 0 : f.shield ?? 0 };
  });
  const cap = $derived(levelCap(hero.ascensions));
  /** Beslutninger, der venter på helten: points at sætte, og om den kan ascende. Vises som små mærker under navnet. */
  const toPlace = $derived(pointsToPlace(hero));
  const canAsc = $derived(ascensionUnlocked(game) && canAscend(hero));
  /** Stjerner, der venter på at blive sat. */
  const stars = $derived(starsFree(hero));
  /**
   * Heltens abilities står i en bjælke under XP-bjælken (Jacobs ønske 28. nov. 2026: den afløser tællerne Kills, XP/min, Gold/min og Last drop).
   * Bjælken er skjult, til Abilities er låst op. Der er ét felt pr. åbent slot i det opsæt, helten bruger lige nu, og stregen i feltet viser,
   * hvor tæt abilityen er på at virke igen (Bloodlust: hvor højt den står). Et tryk folder feltets info ud: abilities ændres kun på deres egen skærm.
   */
  const slots = $derived.by(() => {
    if (!abilitiesUnlocked(game)) return [];
    const f = hero.fight, r = f.ab;
    return slotsOf(hero, activeSet(hero)).slice(0, abilitySlots(hero, game)).map((raw, i) => {
      const id = raw && abilityLevel(game, raw) > 0 ? raw : null;
      if (!id) return { i, id: null, name: 'Empty', p: 0 };
      let p: number;
      if (id === 'power') p = (r?.hits ?? 0) / ABILITY.power.every;
      else if (id === 'flurry') p = (r?.flurry ?? 0) / ABILITY.flurry.cd;
      else if (id === 'bash') p = (r?.bash ?? 0) / ABILITY.bash.cd;
      else if (id === 'lust') p = f.phase === 'fight' ? Math.min(ABILITY.lust.max, Math.floor((r?.lust ?? 0) / ABILITY.lust.every)) / ABILITY.lust.max : 0;
      // Iron Skin: fuld, mens den virker, og ellers på vej mod den næste. Execute, Rush og Plunder virker hele tiden.
      else if (id === 'skin') p = (r?.skinOn ?? 0) > 0 ? 1 : (r?.skin ?? 0) / ABILITY.skin.cd;
      else if (id === 'execute' || id === 'rush' || id === 'plunder') p = 1;
      else p = f.mode === 'farm' ? 1 - Math.max(0, r?.wind ?? 0) / ABILITY.wind.cd : r?.windUsed ? 0 : 1;
      return { i, id, name: ABILITIES.find(a => a.id === id)!.name, p: Math.max(0, Math.min(1, p)) };
    });
  });
  /** Det slot, hvis info er foldet ud, eller null. */
  let open: number | null = $state(null);
  const shown = $derived(open !== null ? slots.find(x => x.i === open && x.id) ?? null : null);
  /** Hvor abilityen står lige nu, i ord: det, stregen i feltet viser. */
  function status(id: AbilityId): string {
    const f = hero.fight, r = f.ab, cds = cooldownSpeed(game);
    const left = (at: number, cd: number) => { const t = Math.max(0, cd - at) / cds; return t < 0.05 ? 'Ready' : `Ready in ${t.toFixed(1)} s`; };
    if (id === 'power') { const n = ABILITY.power.every - (r?.hits ?? 0); return n <= 1 ? 'Next hit' : `In ${n} hits`; }
    if (id === 'flurry') return left(r?.flurry ?? 0, ABILITY.flurry.cd);
    if (id === 'bash') return left(r?.bash ?? 0, ABILITY.bash.cd);
    if (id === 'lust') return `${f.phase === 'fight' ? Math.min(ABILITY.lust.max, Math.floor((r?.lust ?? 0) / ABILITY.lust.every)) : 0}/${ABILITY.lust.max} built up`;
    if (id === 'skin') return (r?.skinOn ?? 0) > 0 ? `Active ${Math.max(0, r!.skinOn).toFixed(1)} s` : left(r?.skin ?? 0, ABILITY.skin.cd);
    if (id === 'execute' || id === 'rush' || id === 'plunder') return 'Always on';
    if (f.mode !== 'farm') return r?.windUsed ? 'Used' : 'Ready';
    const t = Math.max(0, r?.wind ?? 0) / cds;
    return t < 0.05 ? 'Ready' : `Ready in ${t.toFixed(0)} s`;
  }

  /** Kalder helten tilbage fra minen til sin mob. */
  function recall() {
    if (leaveMine(game, hero)) save();
  }
  /** Trækker helten ud af dungeonen, før den dør. */
  function retreat() {
    const ev: GameEvent[] = [];
    if (hero.fight.delve ? leaveDelve(game, hero, ev) : leaveDungeon(game, hero, ev)) ev.forEach(emit);
  }

  let canvas: HTMLCanvasElement;
  let card: HTMLElement;
  let xpBar: HTMLElement;
  onMount(() => onFrame(() => drawLane(canvas, game, hero)));

  // Små blink, når en belønning lander (se signals.svelte.ts og pulse.ts).
  $effect(() => {
    if (!signals.xp[hero.id]) return;
    pulse(xpBar, 'xp', [{ filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], { duration: 180 });
  });
  $effect(() => {
    if (!signals.level[hero.id]) return;
    pulse(card, 'level', [{ boxShadow: '0 0 0 4px var(--hero)' }, { boxShadow: '0 0 0 12px transparent' }], { duration: 650, easing: 'ease-out' });
  });
</script>

<article class="card hcard" class:boss={inBoss || !!mineBoss} class:dungeon={!!floor} class:mine={mining && !mineBoss} bind:this={card}>
  <div class="hc-head">
    <div class="hc-left">
      <span class="hc-name">
        {hero.name} <span class="lv" class:capped>Lv {hero.level}{Number.isFinite(cap) ? `/${cap}` : ''}</span>
        {#if hero.ascensions > 0 && !RUNS.on}<span class="stars" title="Ascension level">★{hero.ascensions}</span>{/if}
      </span>
      {#if toPlace > 0 || stars > 0 || canAsc || floor || (mining && !mineBoss)}
        <div class="hc-flags">
          {#if floor}<button type="button" class="flag out" onclick={retreat}>Retreat</button>{/if}
          {#if mining && !mineBoss}<button type="button" class="flag out" onclick={recall}>Recall</button>{/if}
          {#if toPlace > 0}<button type="button" class="flag" aria-label="{toPlace} skill points to place" onclick={() => go('hero', index)}>{toPlace} {toPlace === 1 ? 'point' : 'points'}</button>{/if}
          {#if stars > 0}<button type="button" class="flag star" aria-label="{stars} {stars === 1 ? 'star' : 'stars'} to place" onclick={() => go('hero', index)}>{stars} ★</button>{/if}
          {#if canAsc}<button type="button" class="flag ready" aria-label="At the level cap. Ready to ascend" onclick={() => go('ascension', index)}>Ascend</button>{/if}
        </div>
      {/if}
    </div>
    <!-- Feltet med zone og mob er en knap, der åbner mob-arket (MobSheet.svelte), så helten kan sendes videre uden om kortet. -->
    {#snippet where()}
      <b>{mining ? 'Mine' : delve ? delve.name : floor ? 'The Spire' : zone.name}</b><br>
      {#if mineBoss}
        <span class="bossname">{mineBoss.name}</span>
        {#if (hero.fight.wall ?? 0) > 0}<span class="wild">Barricade {MINE.wall.veins - (hero.fight.wall ?? 0) + 1}/{MINE.wall.veins}</span>{/if}
      {:else if mining && depth}
        <span class="floorname">{depth.name}</span>
        {#if vein && vein.kind !== 'vein'}<span class="wild">{vein.kind === 'rich' ? 'Rich Vein' : 'Crystal Geode'}</span>{/if}
      {:else if delve && floor}
        <span class="floorname">{floor.guard ? 'Boss' : `Room ${hero.fight.room ?? 1}/${zdRoomCount(delve.id)}`}</span>
      {:else if floor}
        <span class="floorname">Floor {floor.floor} · {floor.guard ? 'Guardian' : `Room ${hero.fight.room ?? 1}/${floorRooms(floor.floor)}`}</span>
      {:else if inBoss}
        <span class="bossname">{bossDef(hero.fight.boss!).name}</span>
      {:else if wild}
        <span class="wild">{wild}</span>
      {:else}
        {#if rare}<span class="rare {rare}">{rare === 'elite' ? 'Elite' : 'Golden'}</span>{/if}
        {#if run}<span class="mlv" class:top={run.lv >= runLevel(RUNS.len)}>Lv {run.lv}</span>{/if}
        {mob.name}
        {#if run}<span class="runline"><b>{run.step}/{RUNS.len}</b> · {run.cleared ? 'Cleared' : `Best ${run.best}/${RUNS.len}`}</span>{/if}
      {/if}
      {#if xpNote && !inBoss && !floor && !mining}<span class="xpn" class:up={xm > 1} title="XP depends on the hero's level compared to the mob's">{xpNote}</span>{/if}
      {#if mineBoss}<span class="props"><EnemyTags enemy={mineBoss} /></span>
      {:else if !mining && (floor || !wild)}<span class="props"><EnemyTags enemy={floor ?? (inBoss ? bossDef(hero.fight.boss!) : mob)} /></span>{/if}
    {/snippet}
    {#if mining}
      <!-- En helt i minen: feltet fører til skærmen Mining, hvor den flyttes eller kaldes tilbage. -->
      <button type="button" class="hc-zone pick" aria-label="{hero.name} is in the mine. Open Mining" onclick={() => { ui.depth = depth?.depth ?? 1; go('mining', index); }}>
        <span>{@render where()}</span>
        <svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
      </button>
    {:else if !inBoss && !floor}
      <button type="button" class="hc-zone pick" aria-label="{zone.name}, {mob.name}. Change mob" onclick={() => (ui.mobSheet = index)}>
        <span>{@render where()}</span>
        <svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
      </button>
    {:else}
      <span class="hc-zone">{@render where()}</span>
    {/if}
  </div>

  <canvas bind:this={canvas} aria-label="{hero.name} {mining ? 'in the mine' : `fighting in ${delve ? delve.name : floor ? `the Spire, floor ${floor.floor}` : zone.name}`}"></canvas>

  {#if run}
    <!-- Runnets 20 trin: de klarede i mint, det nuværende lyst, og en guldstreg ved det bedste trin, mobben er nået til.
         Mini-milestones (5, 10 og 15) har en lille rude under deres trin: tom, til den er hentet, og derefter guld. -->
    <div class="run" role="img" aria-label="{mob.name}: {run.step} of {RUNS.len}. {run.cleared ? 'Cleared' : `Best ${run.best} of ${RUNS.len}`}">
      <span class="pips">
        {#each { length: RUNS.len } as _, i (i)}
          <i class:done={i + 1 < run.step} class:now={i + 1 === run.step} class:best={!run.cleared && run.best > 0 && i + 1 === run.best}
            class:mark={RUNS.milestones.at.includes(i + 1)} class:got={RUNS.milestones.at.includes(i + 1) && run.best >= i + 1}></i>
        {/each}
      </span>
      {#if run.shield > 0}<span class="shield" title="Vanguard shield">Shield {fmt(run.shield)}</span>{/if}
    </div>
  {/if}

  <div class="xp" class:capped bind:this={xpBar} title={capped ? 'At the level cap' : `XP ${fmt(hero.xp)} / ${fmt(xpToNext(hero.level))}`}><i style="width:{xpPct}%"></i></div>

  {#if slots.length}
    <div class="abil" style="grid-template-columns:repeat({slots.length}, minmax(0, 1fr))">
      {#each slots as c (c.i)}
        {#if c.id}
          <button type="button" class="ab" class:full={c.p >= 1} class:sel={open === c.i} aria-expanded={open === c.i} aria-label="{c.name}. Show what it does" onclick={() => (open = open === c.i ? null : c.i)}>
            <span class="ab-top"><Icon name={ABILITY_ICON[c.id]} size={16} /><b>{c.name}</b></span>
            <span class="ab-bar"><i style="width:{c.p * 100}%"></i></span>
          </button>
        {:else}
          <div class="ab none"><span class="ab-top"><b>Empty</b></span><span class="ab-bar"></span></div>
        {/if}
      {/each}
    </div>
    {#if shown && shown.id}
      {@const lv = abilityLevel(game, shown.id)}
      <div class="ab-info">
        <div class="ai-head"><b>{shown.name}</b><span>Lv {lv}/{abilityMaxLevel()}</span><em>{status(shown.id)}</em></div>
        <p>{ABILITY_DESC[shown.id]}. <span>{abilityText(shown.id, lv)}.</span></p>
      </div>
    {/if}
  {/if}
</article>

<style>
  .hcard { overflow: hidden; }
  .hcard.boss { border-color: var(--enemy); }
  .hcard.dungeon { border-color: var(--accent); }
  .hcard.mine { border-color: var(--key); }
  .hc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; padding: 10px 12px 6px; }
  .hc-left { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .hc-flags { display: flex; gap: 6px; flex-wrap: wrap; }
  /* Små mærker i samme form som tier-mærkerne, så de ikke fylder en række for sig. */
  .flag { font: 700 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; line-height: 1; border-radius: 5px; padding: 3px 6px; border: 1.5px solid var(--accent); background: none; color: var(--accent); cursor: pointer; white-space: nowrap; }
  .flag.ready { color: var(--essence); border-color: var(--essence); }
  .flag.out { color: var(--muted); border-color: var(--rule); }
  .flag.star { color: var(--gold); border-color: var(--gold); }
  .lv.capped { color: var(--essence); }
  .xp.capped i { background: var(--essence); }
  .hc-name { font: 700 14px var(--f-mono); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .lv { font-weight: 600; color: var(--muted); font-size: 12px; }
  .stars { font-size: 12px; color: var(--gold); }
  .hc-zone { font: 600 11px var(--f-mono); color: var(--muted); text-align: right; }
  .hc-zone b { color: var(--ink); }
  .hc-zone.pick { display: flex; align-items: center; gap: 8px; background: var(--bg); border: 1.5px solid var(--accent); border-radius: 10px; padding: 5px 7px 5px 10px; cursor: pointer; }
  .chev { flex: none; color: var(--accent); }
  .bossname { color: var(--enemy); font-weight: 700; }
  .floorname { color: var(--accent); font-weight: 700; }
  .wild { color: var(--gold); font-weight: 700; }
  .rare { font-weight: 700; }
  .rare.elite { color: var(--t5); }
  .rare.golden { color: var(--gold); }
  .mlv { color: var(--ink); font-weight: 700; }
  .mlv.top { color: var(--gold); }
  .runline { display: block; font: 600 10px var(--f-mono); letter-spacing: .02em; color: var(--muted); margin-top: 2px; white-space: nowrap; }
  .runline b { color: var(--hero); font-variant-numeric: tabular-nums; }
  .run { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-top: 1.5px solid var(--ink); background: var(--bg); }
  .pips { flex: 1; display: grid; grid-template-columns: repeat(20, minmax(0, 1fr)); gap: 2px; padding-bottom: 8px; }
  .pips i { height: 6px; border-radius: 1.5px; background: var(--rule); }
  .pips i.done { background: var(--hero); }
  .pips i.now { background: var(--ink); }
  .pips i.best { box-shadow: 0 -2px 0 var(--gold); }
  .pips i.mark { position: relative; }
  .pips i.mark::after { content: ''; position: absolute; left: 50%; top: 8px; width: 5px; height: 5px; margin-left: -2.5px; box-sizing: border-box; border: 1px solid var(--muted); transform: rotate(45deg); }
  .pips i.mark.got::after { border-color: var(--gold); background: var(--gold); }
  .shield { flex: none; font: 700 9px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--essence); border: 1.5px solid var(--essence); border-radius: 5px; padding: 2px 5px; line-height: 1; font-variant-numeric: tabular-nums; }
  .xpn { display: block; font: 700 10px var(--f-mono); letter-spacing: .04em; color: var(--enemy); margin-top: 1px; }
  .xpn.up { color: var(--hero); }
  .props { display: flex; justify-content: flex-end; margin-top: 3px; }
  .props:empty { display: none; }
  canvas { display: block; width: 100%; height: 136px; border-top: 1.5px solid var(--ink); }
  .xp { height: 8px; background: var(--rule); border-top: 1.5px solid var(--ink); box-sizing: content-box; }
  .xp i { display: block; height: 100%; background: var(--hero); transition: width .15s linear; }
  /* Heltens abilities: ét felt pr. åbent slot, med en streg for, hvor tæt den er på at virke igen. Et tryk folder info ud. */
  .abil { display: grid; border-top: 1px solid var(--rule); }
  .ab { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 9px 10px 8px; background: none; border: 0; border-right: 1px solid var(--rule); color: var(--muted); text-align: left; cursor: pointer; }
  .ab:last-child { border-right: 0; }
  .ab-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .ab-top b { font: 700 12px var(--f-mono); color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ab-bar { display: block; height: 4px; border-radius: 2px; background: var(--rule); overflow: hidden; }
  .ab-bar i { display: block; height: 100%; background: var(--scroll); }
  .ab.full { color: var(--scroll); }
  .ab.sel { background: var(--bg); }
  .ab.none { cursor: default; }
  .ab.none .ab-top b { color: var(--muted); font-weight: 600; }
  .ab-info { padding: 9px 12px 11px; border-top: 1px solid var(--rule); background: var(--bg); }
  .ai-head { display: flex; align-items: baseline; gap: 8px; }
  .ai-head b { font: 700 13px var(--f-mono); }
  .ai-head span { font: 600 11px var(--f-mono); color: var(--scroll); }
  .ai-head em { margin-left: auto; font: 600 11px var(--f-mono); font-style: normal; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ab-info p { margin: 4px 0 0; font-size: 12px; color: var(--muted); text-wrap: pretty; }
  .ab-info p span { color: var(--ink); }
</style>
