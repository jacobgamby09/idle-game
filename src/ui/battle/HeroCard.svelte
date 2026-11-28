<script lang="ts">
  import { onMount } from 'svelte';
  import { ABILITIES, ABILITY, abilitySlots, activeSet, loadout, slotsOf, type AbilityId, BOSSES, ascensionUnlocked, atCap, bossDef, canAscend, dungeonFoe, floorRooms, fmt, leaveDelve, leaveDungeon, ZD, zdDef, levelCap, pointsToPlace, starsFree, isChestEnemy, isMountEnemy, isRareKind, mobDef, mountDef, reqProgress, bossStatus, xpMult, xpToNext, zoneDef, parseItem, type GameEvent } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { emit, game, go, onFrame, ui } from '../game.svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { ABILITY_ICON, tierClass, slotDef, xpEffect } from '../labels';
  import { pulse } from '../pulse';
  import { drawLane } from './lane';
  import { signals } from './signals.svelte';
  import { lastDrop, rates } from './stats.svelte';

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };

  let { index }: { index: number } = $props();

  const hero = $derived(game.heroes[index]!);
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  /** Det floor, helten står på i Endless Dungeon, eller null uden for den. */
  const floor = $derived(hero.fight.mode === 'dungeon' && (hero.fight.floor > 0 || hero.fight.delve) ? dungeonFoe(hero.fight) : null);
  /** Zone Dungeonen, helten er i (et run på Auto-Repeat kører her på kortet), eller null. */
  const delve = $derived(hero.fight.delve ? zdDef(hero.fight.delve) : null);
  const mob = $derived(mobDef(hero.target));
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
  /** Hvad level-forskellen til mobben gør ved heltens XP. 1 er fuld XP. */
  const xm = $derived(inBoss || floor ? 1 : xpMult(hero.level, mob.level));
  const rate = $derived(rates[hero.id]);
  /** Beslutninger, der venter på helten: points at sætte, og om den kan ascende. Vises som små mærker under navnet. */
  const toPlace = $derived(pointsToPlace(hero));
  const canAsc = $derived(ascensionUnlocked(game) && canAscend(hero));
  /** Stjerner, der venter på at blive sat. */
  const stars = $derived(starsFree(hero));
  /** Heltens abilities som små mærker under navnet. Stregen viser, hvor tæt hver er på at virke igen (Bloodlust: hvor højt den står). */
  const chips = $derived.by(() => {
    const lo = loadout(game, hero);
    if (!lo) return [];
    const f = hero.fight, r = f.ab;
    return slotsOf(hero, activeSet(hero)).slice(0, abilitySlots(hero)).filter((id): id is AbilityId => !!id && lo[id] > 0).map(id => {
      let p: number;
      if (id === 'power') p = (r?.hits ?? 0) / ABILITY.power.every;
      else if (id === 'flurry') p = (r?.flurry ?? 0) / ABILITY.flurry.cd;
      else if (id === 'bash') p = (r?.bash ?? 0) / ABILITY.bash.cd;
      else if (id === 'lust') p = f.phase === 'fight' ? Math.min(ABILITY.lust.max, Math.floor((r?.lust ?? 0) / ABILITY.lust.every)) / ABILITY.lust.max : 0;
      else p = f.mode === 'farm' ? 1 - Math.max(0, r?.wind ?? 0) / ABILITY.wind.cd : r?.windUsed ? 0 : 1;
      return { id, name: ABILITIES.find(a => a.id === id)!.name, p: Math.max(0, Math.min(1, p)) };
    });
  });
  const drop = $derived(lastDrop[hero.id]);
  const dropItem = $derived(drop ? parseItem(drop.key) : null);

  /** Fremskridt mod den boss, der kræver kills på heltens mob (fx 63 af 100). */
  const bossReq = $derived.by(() => {
    for (const b of BOSSES) {
      if (bossStatus(game, b.id) !== 'requirements') continue;
      const r = reqProgress(game, b.id).find(x => x.mob === hero.target && !x.done);
      if (r) return r;
    }
    return null;
  });

  /** Trækker helten ud af dungeonen, før den dør. */
  function retreat() {
    const ev: GameEvent[] = [];
    if (hero.fight.delve ? leaveDelve(game, hero, ev) : leaveDungeon(game, hero, ev)) ev.forEach(emit);
  }

  let canvas: HTMLCanvasElement;
  let card: HTMLElement;
  let xpBar: HTMLElement;
  let dropCell: HTMLElement;
  onMount(() => onFrame(() => drawLane(canvas, game, hero)));

  // Små blink, når en belønning lander (se signals.svelte.ts og pulse.ts).
  $effect(() => {
    if (!signals.xp[hero.id]) return;
    pulse(xpBar, 'xp', [{ filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], { duration: 180 });
  });
  $effect(() => {
    if (!signals.drop[hero.id]) return;
    pulse(dropCell, 'drop', [{ background: 'var(--accent-soft)' }, { background: 'transparent' }], { duration: 600 });
  });
  $effect(() => {
    if (!signals.level[hero.id]) return;
    pulse(card, 'level', [{ boxShadow: '0 0 0 4px var(--hero)' }, { boxShadow: '0 0 0 12px transparent' }], { duration: 650, easing: 'ease-out' });
  });
</script>

<article class="card hcard" class:boss={inBoss} class:dungeon={!!floor} bind:this={card}>
  <div class="hc-head">
    <div class="hc-left">
      <span class="hc-name">
        {hero.name} <span class="lv" class:capped>Lv {hero.level}/{levelCap(hero.ascensions)}</span>
        {#if hero.ascensions > 0}<span class="stars" title="Ascension level">★{hero.ascensions}</span>{/if}
      </span>
      {#if toPlace > 0 || stars > 0 || canAsc || floor}
        <div class="hc-flags">
          {#if floor}<button type="button" class="flag out" onclick={retreat}>Retreat</button>{/if}
          {#if toPlace > 0}<button type="button" class="flag" aria-label="{toPlace} skill points to place" onclick={() => go('hero', index)}>{toPlace} {toPlace === 1 ? 'point' : 'points'}</button>{/if}
          {#if stars > 0}<button type="button" class="flag star" aria-label="{stars} {stars === 1 ? 'star' : 'stars'} to place" onclick={() => go('hero', index)}>{stars} ★</button>{/if}
          {#if canAsc}<button type="button" class="flag ready" aria-label="At the level cap. Ready to ascend" onclick={() => go('ascension', index)}>Ascend</button>{/if}
        </div>
      {/if}
      {#if chips.length}
        <button type="button" class="abs" aria-label="Abilities: {chips.map(c => c.name).join(', ')}. Open Abilities" onclick={() => { ui.abilitySet = 'zones'; go('abilities', index); }}>
          {#each chips as c (c.id)}
            <span class="abchip" class:full={c.p >= 1} title={c.name}><Icon name={ABILITY_ICON[c.id]} size={13} /><i style="width:{c.p * 100}%"></i></span>
          {/each}
        </button>
      {/if}
    </div>
    <!-- Feltet med zone og mob er en knap, der åbner mob-arket (MobSheet.svelte), så helten kan sendes videre uden om kortet. -->
    {#snippet where()}
      <b>{delve ? delve.name : floor ? 'The Spire' : zone.name}</b><br>
      {#if delve && floor}
        <span class="floorname">{floor.guard ? 'Boss' : `Room ${hero.fight.room ?? 1}/${ZD.rooms}`}</span>
      {:else if floor}
        <span class="floorname">Floor {floor.floor} · {floor.guard ? 'Guardian' : `Room ${hero.fight.room ?? 1}/${floorRooms(floor.floor)}`}</span>
      {:else if inBoss}
        <span class="bossname">{bossDef(hero.fight.boss!).name}</span>
      {:else if wild}
        <span class="wild">{wild}</span>
      {:else}
        {#if rare}<span class="rare {rare}">{rare === 'elite' ? 'Elite' : 'Golden'}</span>{/if}
        {mob.name}
      {/if}
      {#if floor || !wild}<span class="props"><EnemyTags enemy={floor ?? (inBoss ? bossDef(hero.fight.boss!) : mob)} /></span>{/if}
    {/snippet}
    {#if !inBoss && !floor}
      <button type="button" class="hc-zone pick" aria-label="{zone.name}, {mob.name}. Change mob" onclick={() => (ui.mobSheet = index)}>
        <span>{@render where()}</span>
        <svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
      </button>
    {:else}
      <span class="hc-zone">{@render where()}</span>
    {/if}
  </div>

  <canvas bind:this={canvas} aria-label="{hero.name} fighting in {delve ? delve.name : floor ? `the Spire, floor ${floor.floor}` : zone.name}"></canvas>

  <div class="xp" class:capped bind:this={xpBar} title={capped ? 'At the level cap' : `XP ${fmt(hero.xp)} / ${fmt(xpToNext(hero.level))}`}><i style="width:{xpPct}%"></i></div>

  <div class="counters">
    <div class="ctr">
      <small>Kills</small>
      <b>{fmt(game.kills[hero.target] ?? 0)}</b>
      {#if bossReq}
        <span class="note boss">BOSS {fmt(bossReq.kills)}/{fmt(bossReq.need)}</span>
        <div class="mini"><i style="width:{Math.min(100, (bossReq.kills / bossReq.need) * 100)}%"></i></div>
      {:else}
        <span class="note"></span>
      {/if}
    </div>
    <div class="ctr">
      <small>XP/min</small>
      <b>{fmt(rate?.xp ?? 0)}</b>
      <span class="note xpm" class:up={xm > 1} title="XP depends on the hero's level compared to the mob's">{xpEffect(xm)}</span>
    </div>
    <div class="ctr">
      <small>Gold/min</small>
      <b>{fmt(rate?.gold ?? 0)}</b>
      <span class="note"></span>
    </div>
    <div class="ctr" bind:this={dropCell}>
      <small>Last drop</small>
      {#if dropItem}
        <b class="drop">
          <span class={tierClass(dropItem.tier)}><Icon name={ICON[dropItem.slot]!} size={15} /></span>
          <span class="tier {tierClass(dropItem.tier)}">T{dropItem.tier}</span>
        </b>
        <span class="note" class:new={drop?.newTier}>{drop?.newTier ? 'NEW TIER' : slotDef(dropItem.slot).item.toUpperCase()}</span>
      {:else}
        <b class="muted">—</b>
        <span class="note"></span>
      {/if}
    </div>
  </div>
</article>

<style>
  .hcard { overflow: hidden; }
  .hcard.boss { border-color: var(--enemy); }
  .hcard.dungeon { border-color: var(--accent); }
  .hc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; padding: 10px 12px 6px; }
  .hc-left { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .hc-flags { display: flex; gap: 6px; flex-wrap: wrap; }
  /* Små mærker i samme form som tier-mærkerne, så de ikke fylder en række for sig. */
  .flag { font: 700 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; line-height: 1; border-radius: 5px; padding: 3px 6px; border: 1.5px solid var(--accent); background: none; color: var(--accent); cursor: pointer; white-space: nowrap; }
  .flag.ready { color: var(--essence); border-color: var(--essence); }
  .flag.out { color: var(--muted); border-color: var(--rule); }
  .flag.star { color: var(--gold); border-color: var(--gold); }
  .abs { display: flex; gap: 5px; background: none; border: 0; padding: 0; cursor: pointer; align-self: flex-start; }
  .abchip { position: relative; width: 24px; height: 22px; border: 1.5px solid var(--rule); border-radius: 6px; display: grid; place-items: center; color: var(--muted); overflow: hidden; }
  .abchip i { position: absolute; left: 0; bottom: 0; height: 3px; background: var(--scroll); }
  .abchip.full { border-color: var(--scroll); color: var(--scroll); }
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
  .props { display: flex; justify-content: flex-end; margin-top: 3px; }
  .props:empty { display: none; }
  canvas { display: block; width: 100%; height: 112px; border-top: 1.5px solid var(--ink); }
  .xp { height: 8px; background: var(--rule); border-top: 1.5px solid var(--ink); box-sizing: content-box; }
  .xp i { display: block; height: 100%; background: var(--hero); transition: width .15s linear; }
  .counters { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--rule); }
  .ctr { padding: 8px 10px; border-right: 1px solid var(--rule); min-width: 0; }
  .ctr:last-child { border-right: 0; }
  .ctr small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .ctr b { display: block; font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ctr b.drop { display: flex; align-items: center; gap: 5px; height: 20px; }
  .note { font: 600 9px var(--f-mono); letter-spacing: .06em; display: block; min-height: 12px; white-space: nowrap; }
  .note.boss { color: var(--enemy); }
  .note.xpm { color: var(--enemy); }
  .note.xpm.up { color: var(--hero); }
  .note.new { color: var(--accent); }
  .mini { height: 3px; background: var(--rule); border-radius: 2px; overflow: hidden; margin-top: 3px; }
  .mini i { display: block; height: 100%; background: var(--enemy); }
</style>
