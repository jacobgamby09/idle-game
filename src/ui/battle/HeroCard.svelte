<script lang="ts">
  import { onMount } from 'svelte';
  import {
    ATLAS, MINE, RUNS, abilitiesUnlocked,
    ascensionUnlocked, atCap, atlasNode, bossDef, canAscend, depthDef, dungeonFoe, fmt, heroStats,
    onTrail, idleMob, isAtlasNode, isChestEnemy, isMountEnemy, leaveDelve, leaveDungeon, leaveMine, levelCap, mineBossDef,
    mineDamage, mineSpeed, mobDef, mountDef, nodeOfBoss, runLen, runStart, xpToNext, zdDef, zdRoomCount,
    zdWins, zoneDef, type GameEvent,
  } from '../../core/index';
  import { emit, game, go, onFrame, save, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { foeName, itemNameOf } from '../labels';
  import AbilityStrip from './AbilityStrip.svelte';
  import { pulse } from '../pulse';
  import { drawLane } from './lane';
  import { signals } from './signals.svelte';
  import { lastDrop } from './stats.svelte';

  let { index, condensed = false }: { index: number; condensed?: boolean } = $props();

  const hero = $derived(game.heroes[index]!);
  const fight = $derived(hero.fight);
  const boss = $derived(fight.mode === 'boss' && fight.boss ? bossDef(fight.boss) : null);
  const floor = $derived(fight.mode === 'dungeon' && (fight.floor > 0 || fight.delve) ? dungeonFoe(fight) : null);
  const delve = $derived(fight.delve ? zdDef(fight.delve) : null);
  const mining = $derived(fight.mode === 'mine');
  const mineBoss = $derived(mining && fight.boss ? mineBossDef(fight.boss) : null);
  const depth = $derived(mining ? depthDef(mineBoss?.depth ?? hero.mine) : null);
  const veins = $derived(depth ? game.mine.veins[depth.depth - 1] ?? 0 : 0);
  const node = $derived.by(() => {
    if (!ATLAS.on || depth || floor) return null;
    if (boss) return nodeOfBoss(boss.id);
    return isAtlasNode(hero.target) ? atlasNode(hero.target) : null;
  });
  const place = $derived.by(() => {
    if (depth) return mineBoss?.name ?? depth.name + ' Veins';
    if (floor) return delve?.name ?? 'The Spire';
    return boss?.name ?? node?.name ?? zoneDef(mobDef(hero.target).zone).name;
  });
  const special = $derived.by(() => {
    if (fight.mode !== 'farm') return null;
    const id = fight.enemy?.id ?? fight.next;
    if (id && isMountEnemy(id)) return mountDef(id).name + ' · rare';
    return id && isChestEnemy(id) ? 'Chest' : null;
  });
  const queued = $derived(fight.mode === 'farm' && onTrail(hero) ? hero.queue.length + 1 : 0);
  const run = $derived.by(() => {
    if (!RUNS.on || fight.mode !== 'farm' || idleMob(hero.target)) return null;
    const len = runLen(hero.target), cleared = (game.runs.clears[hero.target] ?? 0) > 0;
    return {
      step: fight.run || runStart(game, hero.target), len, cleared,
      best: cleared ? len : game.runs.best[hero.target] ?? 0,
    };
  });

  const cap = $derived(levelCap(hero.ascensions));
  const capped = $derived(atCap(hero));
  const canAsc = $derived(ascensionUnlocked(game) && canAscend(hero));
  const xp = $derived({ label: 'Hero XP', value: hero.xp, max: xpToNext(hero.level), note: capped ? 'Max level' : '' });
  const progress = $derived.by(() => {
    if (depth && !mineBoss) {
      const note = game.defeated[depth.boss.id] ? 'Defeated' : veins >= depth.veins ? 'Ready' : '';
      return { label: 'Mine Boss', value: veins, max: depth.veins, note };
    }
    if (mineBoss && fight.wall) {
      return { label: 'Barricade', value: MINE.wall.veins - fight.wall + 1, max: MINE.wall.veins, note: '' };
    }
    if (delve && !floor?.guard) return { label: 'Rooms', value: fight.room ?? 1, max: zdRoomCount(delve.id), note: '' };
    if ((mineBoss || boss || floor?.guard) && fight.enemy) {
      return { label: 'Boss HP', value: Math.ceil(fight.enemy.hp), max: Math.ceil(fight.enemy.maxHp), note: '' };
    }
    if (run) return { label: 'Gauntlet', value: run.step, max: run.len, note: '' };
    return xp;
  });
  const pct = $derived(progress.note ? 100 : Math.min(100, Math.max(0, 100 * progress.value / progress.max)));
  const stats = $derived(heroStats(game, hero));
  const hp = $derived(fmt(Math.max(0, Math.ceil(Math.min(fight.hp, stats.maxHp)))));
  const drop = $derived(lastDrop[hero.id]);
  const region = $derived(depth ? 'Mining' : floor ? 'Dungeon' : 'World 1');
  const area = $derived.by(() => {
    if (depth) return 'Floor ' + depth.depth;
    if (floor) return floor.guard ? 'Boss' : delve ? 'Room ' + (fight.room ?? 1) : 'Floor ' + floor.floor;
    if (node) return 'Ring ' + node.band;
    return boss ? 'Boss' : foeName(hero.target);
  });
  const location = $derived(depth ? 'Mining' : delve ? 'Dungeons' : floor ? 'The Spire' : ATLAS.on ? 'Atlas' : 'Zones');
  function visitLocation() {
    details.close();
    if (depth) { ui.depth = depth.depth; go('mining', index); }
    else if (delve) { ui.dungeon = delve.id; go('dungeons', index); }
    else if (floor) go('dungeon', index);
    else if (ATLAS.on) { ui.atlasNode = node?.id ?? null; go('atlas', index); }
    else go('zones', index);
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

  let details: HTMLDialogElement;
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

<article class="hcard" class:condensed class:boss={!!boss || !!mineBoss || !!floor?.guard} class:dungeon={!!floor} class:mine={mining} class:gauntlet={!!run} bind:this={card}>
  <div class="frame">
    <button class="scene" type="button" aria-label="View {hero.name}, level {hero.level}, at {place}" aria-haspopup="dialog" onclick={() => details.showModal()}>
      <canvas bind:this={canvas} aria-hidden="true"></canvas>
      <span class="title">
        {#if condensed}
          <span class="name">{hero.name}<span class="level">Lv {hero.level}</span></span>
          <span class="place"><Icon name={mining ? 'pick' : floor ? 'key' : run ? 'shield' : 'overview'} size={15} />{place} · {area}</span>
        {:else}
          <span class="region">{region} <i></i> {area}</span>
          <span class="name">{place}</span>
        {/if}
      </span>
      <span class="expand" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
          <path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M3 3l6 6m6 0 6-6M3 21l6-6m6 0 6 6"/>
        </svg>
      </span>
    </button>
    <div class="flags">
      {#if floor}<button type="button" onclick={retreat}>Retreat</button>{/if}
      {#if mining && !mineBoss}<button type="button" onclick={recall}>Recall</button>{/if}
      {#if special}<span>{special}</span>{/if}
      {#if queued}<span title="Trail">Trail · {queued} left</span>{/if}
      {#if canAsc}<button type="button" onclick={() => go('ascension', index)}>Ascend</button>{/if}
    </div>
  </div>

  <button type="button" class="outputs" aria-haspopup="dialog" title="View {hero.name}’s stats" onclick={() => details.showModal()}>
    <span class="readout" bind:this={xpBar}>
      <span class="caption">
        <b>{progress.label}{#if run} <span class="muted">· {run.cleared ? 'Cleared' : 'Best ' + run.best}</span>{/if}</b>
        <span>{#if progress.note}{progress.note}{:else}{fmt(progress.value)} <span class="muted">/ {fmt(progress.max)}</span>{/if}</span>
      </span>
      {#if run}
        <span class="pips" aria-hidden="true" style:grid-template-columns="repeat({run.len}, minmax(0, 1fr))">
          {#each { length: run.len } as _, i (i)}
            {@const mark = i + 1 < run.len && RUNS.milestones.at.includes(i + 1)}
            <i class:done={i + 1 < run.step} class:now={i + 1 === run.step} class:best={!run.cleared && i + 1 === run.best} class:mark class:got={mark && run.best >= i + 1}></i>
          {/each}
        </span>
      {:else}
        <span class="track"><i style:width="{pct}%"></i></span>
      {/if}
    </span>
  </button>

  {#if abilitiesUnlocked(game)}
    {#key fight.mode}<AbilityStrip {index} />{/key}
  {/if}
</article>

<dialog bind:this={details} aria-labelledby="name-{hero.id}" closedby="any">
  <header>
    <div>
      <h2 id="name-{hero.id}">{hero.name} <span class="level">Lv {hero.level}{Number.isFinite(cap) ? '/' + cap : ''}</span>
        {#if hero.ascensions > 0 && !RUNS.on}<span class="level">★{hero.ascensions}</span>{/if}
      </h2>
      <div class="region">{region} <i></i> {area}</div>
      <div class="subtitle">{place}{#if floor} · {floor.name}{:else if !mining && !boss} · {special ?? foeName(hero.target)}{/if}</div>
    </div>
    <button type="button" aria-label="Close" onclick={() => details.close()}>×</button>
  </header>
  <dl>
    <div><dt>Health</dt><dd>{hp} / {fmt(Math.ceil(stats.maxHp))}</dd></div>
    {#if (fight.shield ?? 0) > 0}<div><dt>Vanguard shield</dt><dd>{fmt(fight.shield!)}</dd></div>{/if}
    <div><dt>Hero XP</dt><dd>{capped ? 'Max level' : fmt(xp.value) + ' / ' + fmt(xp.max)}</dd></div>
    {#if depth}
      <div><dt>{depth.name} ore</dt><dd>{fmt(game.mine.ores[depth.depth - 1] ?? 0)}</dd></div>
      <div><dt>Veins mined</dt><dd>{fmt(veins)}</dd></div>
      <div><dt>Pickaxe damage</dt><dd>{fmt(mineDamage(game))}</dd></div>
      <div><dt>Swings / sec</dt><dd>{mineSpeed(game).toFixed(2)}</dd></div>
      <div><dt>{depth.boss.name}</dt><dd>{game.defeated[depth.boss.id] ? 'Defeated' : veins >= depth.veins ? 'Ready' : fmt(depth.veins - veins) + ' veins left'}</dd></div>
    {/if}
    {#if !depth || mineBoss}
      <div><dt>Damage</dt><dd>{fmt(stats.damage)}</dd></div>
      <div><dt>Attacks / sec</dt><dd>{stats.speed.toFixed(2)}</dd></div>
      <div><dt>Armor</dt><dd>{fmt(stats.block)}</dd></div>
      {#if run}
        <div><dt>Gauntlet</dt><dd>{run.step} / {run.len}</dd></div>
        <div><dt>Best run</dt><dd>{run.cleared ? 'Cleared' : run.best + ' / ' + run.len}</dd></div>
      {/if}
      {#if delve}
        <div><dt>Rooms</dt><dd>{floor?.guard ? zdRoomCount(delve.id) : fight.room ?? 1} / {zdRoomCount(delve.id)}</dd></div>
        <div><dt>Wins</dt><dd>{fmt(zdWins(game, delve.id))}</dd></div>
        <div><dt>Keys left</dt><dd>{fmt(game.zd.keys)}</dd></div>
      {/if}
      {#if queued}<div><dt>Trail</dt><dd>{[hero.target, ...hero.queue].map(id => atlasNode(id).name).join(' → ')}</dd></div>{/if}
    {/if}
    {#if drop}<div><dt>Last drop</dt><dd>{itemNameOf(drop.key)}{drop.newTier ? ' · New best' : ''}</dd></div>{/if}
  </dl>
  <footer>
    <button type="button" onclick={() => { details.close(); go('hero', index); }}>Heroes</button>
    <button type="button" class="primary" onclick={visitLocation}>{location === 'Atlas' ? 'View on Atlas' : 'View ' + location} →</button>
  </footer>
</dialog>

<style>
  .hcard, dialog { color: var(--ink); font: 500 14px/1.26 var(--f-ui); font-variant-numeric: tabular-nums; container-type: inline-size; }
  .hcard {
    --lo: #415cde;
    --hi: #8ebeff;
    --end: #a1ebff;
    --pad: clamp(14px, 4.5vw, 18px);
    flex: none;
    width: 100%;
    background: var(--bg);
  }
  .hcard.condensed { background: var(--panel); }
  .gauntlet { --hi: var(--teal); }
  .mine { --lo: #bc643c; --hi: #ffbd7d; --end: #ffde9e; }
  .dungeon { --lo: #804dbf; --hi: #d2aeff; --end: #e6cdff; }
  .boss { --lo: #c74057; --hi: #ff9988; --end: #ffb595; }
  button { border: 0; cursor: pointer; background: transparent; padding: 0; text-align: left; }
  button:focus-visible { outline: 2px solid var(--gold); outline-offset: -2px; }
  .frame { position: relative; }
  .scene { display: block; position: relative; width: 100%; height: var(--solo-height, clamp(232px, 64cqw, 254px)); overflow: hidden; background: #191e49; }
  .condensed .scene { height: clamp(168px, 22dvh, 198px); }
  canvas { display: block; width: 100%; height: 100%; font-variant-numeric: tabular-nums; }
  .scene::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(180deg,transparent 90%,#0d162d80 97%,#0d162d),
                radial-gradient(ellipse at top left,#090f25b0,#070e2030 34%,transparent 53%);
    pointer-events: none;
  }
  .condensed .scene::after {
    background: linear-gradient(180deg,#0b102b8c 0%,transparent 40%,transparent 90%,#0d162d80 97%,#0d162d),
                radial-gradient(ellipse at top left,#090f27b8,transparent 58%);
  }
  .title { position: absolute; z-index: 1; left: var(--pad); top: 21px; display: grid; gap: 5px; text-shadow: 0 2px 6px #030724ad; }
  .region, .name, .place { display: flex; align-items: center; gap: 6px; }
  .region { font-size: 11px; color: var(--gold); font-weight: 700; text-transform: uppercase; letter-spacing: 2px; }
  .region i, .track i::after {
    width: 9px; height: 9px; background: currentColor;
    clip-path: polygon(50% 0,62% 35%,100% 50%,62% 65%,50% 100%,38% 65%,0 50%,38% 35%);
  }
  .name, h2 { font: 600 clamp(26px,8.6cqw,35px)/1 var(--f-title); color: #fffaee; letter-spacing: -.65px; gap: 9px; align-items: baseline; }
  .condensed .title { top: 12px; gap: 2px; }
  .condensed .name, h2 { font-size: 27px; }
  .level { font: 700 12px var(--f-ui); letter-spacing: 0; color: var(--gold); white-space: nowrap; }
  .place, .subtitle { color: #e1e9fa; font-weight: 600; font-size: 13px; }
  .place :global(svg) { color: var(--gold); }
  .expand, .flags { position: absolute; z-index: 1; top: 15px; right: var(--pad); display: flex; gap: 5px; }
  .expand, .flags > * { align-items: center; justify-content: center; height: 30px; border: 1px solid #f4e3b94a; background: #090e22a8; color: #fff3d3; }
  .expand { width: 30px; border-radius: 50%; }
  .flags { right: calc(var(--pad) + 37px); }
  .flags > * { display: inline-flex; padding: 0 8px; border-radius: 7px; font-size: 11px; font-weight: 700; }
  .flags { pointer-events: none; }
  .flags button { pointer-events: auto; }
  .outputs { display: block; width: 100%; padding: 10px var(--pad); background: linear-gradient(#0d162d,transparent); }
  .readout { display: grid; gap: 8px; }
  .caption { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; font-size: 13px; font-weight: 600; white-space: nowrap; }
  .caption b { color: var(--hi); }
  .condensed .caption { font-size: 12px; white-space: normal; }
  .condensed .caption > span { text-align: right; }
  .track { display: block; height: 6px; background: #253250; border-radius: 2px; }
  .condensed .track { height: 5px; }
  .track i { display: block; position: relative; height: 100%; border-radius: 2px; background: linear-gradient(90deg,var(--lo),var(--hi) 80%,var(--end)); box-shadow: inset 0 1px #bde8ff55,0 0 11px #4ba9ff22; }
  .track i::after { content: ''; position: absolute; width: 14px; height: 14px; top: 50%; right: 0; transform: translate(50%,-50%); color: #eeffff; }
  .condensed .track i::after { width: 12px; height: 12px; }
  .pips { display: grid; gap: 2px; padding-bottom: 8px; }
  .pips i { height: 6px; border-radius: 1.5px; background: var(--rule); }
  .pips i.done { background: var(--teal); }
  .pips i.now { background: var(--ink); }
  .pips i.best { box-shadow: 0 -2px 0 var(--gold); }
  .pips i.mark { position: relative; }
  .pips i.mark::after { content: ''; position: absolute; left: 50%; top: 8px; width: 5px; height: 5px; margin-left: -2.5px; box-sizing: border-box; border: 1px solid var(--muted); transform: rotate(45deg); }
  .pips i.mark.got::after { border-color: var(--gold); background: var(--gold); }
  dialog { width: min(440px,100%); max-width: none; max-height: 85dvh; margin: auto auto 0; padding: 16px var(--gutter-r) calc(18px + var(--safe-b)) var(--gutter-l); background: var(--sheet); border: 0; border-top: 1px solid var(--rim); border-radius: 16px 16px 0 0; overscroll-behavior: contain; }
  dialog::backdrop { background: var(--scrim); }
  header, footer, dl div { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  h2 { text-transform: none; margin: 0 0 4px; }
  header button { font-size: 25px; width: 44px; height: 44px; text-align: center; color: var(--muted); }
  dialog .region { margin: 8px 0 4px; font-size: 10px; }
  dialog header { border-bottom: 1px solid var(--edge); padding-bottom: 12px; }
  dl { display: grid; gap: 8px; font-size: 13px; margin: 14px 0 18px; }
  dt { color: var(--muted); flex: none; }
  dd { margin: 0; font-weight: 700; text-align: right; }
  footer button { text-align: center; flex: 1; height: 44px; font-weight: 700; border: 1px solid var(--edge); border-radius: 6px; }
  footer .primary { flex: 1.6; color: var(--on-accent); background: var(--action); }
</style>
