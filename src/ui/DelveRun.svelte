<script lang="ts">
  import { onMount } from 'svelte';
  import {
    canEnterDelve, zdFree, zdRoomCount, dungeonFoe, enterDelve, fmt, heroStats, keystoneDef, leaveDelve,
    parseItem, relicDef, rollOf, zdDef, zdRing, zdWait, type GameEvent, type Hero, type PackId,
  } from '../core/index';
  import { drawLane, laneBusy, laneMute } from './battle/lane';
  import { SPEEDS, emit, game, go, onEvent, onFrame, save, ui } from './game.svelte';
  import { DELVE_VISUALS, hdBgUrl, hdEnemyUrl, hdIconUrl } from './art/hd';
  import { PACK_NAME } from './cards/open';
  import Icon from './Icon.svelte';
  import RollStat from './RollStat.svelte';
  import { clock, itemName, relicLine, stoneLine, type RollLine } from './labels';
  import { worlds } from './dungeons/dungeons';
  import './dungeons/dungeons.css';

  const run = ui.delve!;
  const d = zdDef(run.id);
  /** Rum før bossen (fem, og tre i Mossy Burrow), og ruderne under banen: et pr. rum og bossen. */
  const count = zdRoomCount(run.id), rooms = count + 1;
  const free = zdFree(run.id);
  const hero = $derived(game.heroes.find(h => h.id === run.hero) ?? game.heroes[0]!);
  const inside = $derived(hero.fight.delve === run.id);
  let room = $state(1);
  $effect(() => { if (!over && inside && (hero.fight.room ?? 0) > 0) room = hero.fight.room!; });
  const foe = $derived(inside ? dungeonFoe(hero.fight) : null);

  let canvas: HTMLCanvasElement;
  let over = $state(false);
  let left = $state(false);
  /** Udfaldet, som kernen meldte det. Uden en hændelse (fanen var skjult) vises kun, at runnet er slut. */
  let end = $state<(GameEvent & { t: 'delve' }) | null>(null);
  const won = $derived(!!end?.won);
  let pack = $state<PackId | null>(null);
  let awaitingPack = false;
  let freeze = 0;
  let button: HTMLButtonElement | undefined = $state();

  /** Helten, som den stod, da runnet sluttede: faldet, eller stående i det tomme rum. Banen tegnes herfra, når runnet er slut. */
  let frozen: Hero | null = null;
  function finish(e?: GameEvent & { t: 'delve' }) {
    if (over) return;
    over = true;
    end = e ?? null;
    awaitingPack = !!e?.won;
    if (e) room = Math.min(e.room + (e.won ? 0 : 1), rooms);
    freeze = performance.now() + 900;
    // Kernen har allerede sendt helten videre (til sin mob, eller ind i det næste run på Auto-Repeat). Billedet her er runnets eget slut.
    const snap = $state.snapshot(hero) as Hero;
    Object.assign(snap.fight, { mode: 'farm', delve: null, boss: null, phase: e && !e.won && !left ? 'dead' : 'walk', enemy: null, next: null, atk: 0 });
    frozen = snap;
    laneMute(run.hero, true);
  }
  onMount(() => {
    let settled = false;
    const offs = [
      onFrame(() => {
        if (!over) { drawLane(canvas, game, hero, true); return; }
        awaitingPack = false;
        if (settled) return;
        drawLane(canvas, game, frozen ?? hero, true, d.id);
        // Slut-effekterne (gnister, mønter, "DUNGEON CLEARED") spilles færdige, og så står billedet stille. Loftet er en sikring.
        const now = performance.now();
        if (now >= freeze && (!laneBusy(run.hero) || now >= freeze + 3000)) settled = true;
      }),
      onEvent(e => {
        if (e.t === 'delve' && e.hero === run.hero && e.id === run.id) finish(e);
        // Kernen udsender et eventuelt pack-drop umiddelbart efter sejren.
        if (awaitingPack && e.t === 'pack' && e.hero === run.hero && e.from === 'dungeon') {
          pack = e.pack;
          awaitingPack = false;
        }
      }),
    ];
    return () => { offs.forEach(off => off()); laneMute(run.hero, false); };
  });
  $effect(() => { if (!inside) finish(); });
  $effect(() => { if (over) button?.focus(); });

  const hp = $derived(Math.max(0, Math.min(1, hero.fight.hp / heroStats(game, hero).maxHp)));
  function retreat() {
    left = true;
    const ev: GameEvent[] = [];
    if (leaveDelve(game, hero, ev)) {
      ev.forEach(emit);
      save();
    }
  }
  function cycleSpeed() {
    const i = SPEEDS.indexOf(ui.speed as (typeof SPEEDS)[number]);
    ui.speed = SPEEDS[(i + 1) % SPEEDS.length]!;
  }

  const gear = $derived(end?.gear ? parseItem(end.gear) : null);
  const canAgain = $derived(over && canEnterDelve(game, hero, run.id));
  function done() {
    ui.delve = null;
    ui.dungeon = run.id;
    go('dungeons');
  }
  function again() {
    if (!enterDelve(game, hero, run.id)) return;
    save();
    ui.delve = { hero: hero.id, id: run.id };
  }

  const look = DELVE_VISUALS[d.id];
  const wait = $derived(Math.ceil(zdWait(game,d.id)));
  const label = $derived(!over ? (foe?.guard ? d.bossName : 'Room ' + room + ' of ' + count)
    : won ? 'Dungeon cleared' : left ? 'Retreated' : end ? 'Defeated' : 'Run ended');
</script>
{#snippet find(name: string, icon: string, rolled: RollLine, kept: RollLine, best: boolean, was?: string)}
  <div class="find dg-row" class:kept={!best}>
    <img alt="" src={hdIconUrl(icon)}/>
    <div>
      <small class="dg-kicker">{!best ? 'Kept yours' : was ? 'New best' : 'Discovered'}</small>
      <b>{name}</b>
      <RollStat line={best ? rolled : kept} {was}/>
      {#if !best}<p>{rolled.val} roll converted to Scrolls</p>{/if}
    </div>
  </div>
{/snippet}

<div class="dg-run" style:--tint={worlds[d.id].tone} style:--art={'url("' + hdBgUrl(look.bg) + '")'}>
  <div class="wrap">
    <div class="top dg-in dg-split">
      <span class="dg-kicker dg-row"><i class="north-star"></i> Ring {zdRing(d.id)} · {hero.name}</span>
      <button type="button" class="speed" onclick={cycleSpeed} aria-label="Test speed ×{ui.speed}"><Icon name="double" size={16}/>×{ui.speed}</button>
    </div>
    <header>
      <h1>{d.name}</h1>
      <p class:success={won} class:loss={over && !won} aria-live="polite">{label}</p>
    </header>
    <ol class="path dg-in" aria-label="{count} rooms and boss">
      {#each Array(rooms) as _,i}
        {@const guard = i === count}
        {@const clear = won || i+1 < room}
        <li class:guard class:clear class:here={!won && i+1 === room} aria-label="{guard ? 'Boss' : 'Room ' + (i+1)}{clear ? ' cleared' : ''}">
          <span>{#if clear}✓{:else if guard}<Icon name="skull" size={20}/>{:else}{i+1}{/if}</span>
        </li>
      {/each}
    </ol>
    <canvas bind:this={canvas} class:dim={over && !won} aria-label="{hero.name} in {d.name}"></canvas>
    {#if !over}
      <section class="live dg-in">
        <div class="dg-split"><b>{hero.name} · Lv {hero.level}</b><strong>{Math.ceil(hp*100)}% HP</strong></div>
        <div class="hp"><i style:width={hp*100 + '%'}></i></div>
        <div class="boss dg-row"><img src={hdEnemyUrl(look.boss)} alt="" />
          <div><small class="dg-kicker">{foe?.guard ? 'Boss' : 'Final room'}</small><b>{d.bossName}</b></div>
        </div>
        <button class="dg-secondary" type="button" onclick={retreat}>Retreat</button>
      </section>
    {:else}
      <section class="receipt dg-in" aria-live="polite">
        {#if won && end}
          {#if end.keystone && end.stone}
            {@const k = end.keystone}
            {@const st = end.stone}
            {@render find(keystoneDef(k).name,'keystone-' + k,stoneLine(game,k,st.q),stoneLine(game,k),st.best,
              st.best && st.was !== undefined ? stoneLine(game,k,st.was).val : undefined)}
          {/if}
          {#each end.relics as r (r.id)}
            {#if r.q !== undefined}
              {@render find(relicDef(r.id).name,'relic-' + r.id,relicLine(r.id,r.q),relicLine(r.id,rollOf(game,r.id)),!!r.best,
                r.best && r.was !== undefined ? relicLine(r.id,r.was).val : undefined)}
            {/if}
          {/each}
          <div class="prizes">
            <span><Icon name="coin" size={21}/><b>+{fmt(end.gold)}</b>Gold</span>
            {#if gear}<span><Icon name={gear.slot === 'weapon' ? 'sword' : gear.slot === 'armor' ? 'chest' : gear.slot} size={21}/><b style:color={'var(--t' + gear.tier + ')'}>{itemName(gear.slot,gear.tier)}</b>Gear</span>{/if}
            {#if end.scrolls > 0}<span><Icon name="scroll" size={21}/><b>+{end.scrolls}</b>Scrolls</span>{/if}
          </div>
          {#if pack}<p class="pack dg-row"><Icon name="cards" size={16}/>{PACK_NAME[pack]} added to storage</p>{/if}
        {:else if end}
          <div class="dg-split"><span>{left ? hero.name + ' left' : hero.name + ' fell'} {end.room >= count ? 'at the boss' : 'in room ' + (end.room+1)}</span><b>{Math.min(end.room,count)}/{count} rooms cleared</b></div>
        {/if}
        {#if end}
          <div class="cost dg-split">
            {#if free}
              <span>No Key needed</span>
              {#if wait}<b class="dg-row"><Icon name="clock" size={15}/>{clock(wait)}</b>{/if}
            {:else}
              <span>{won ? end.free ? 'Key spared' : '1 Key used' : 'No Key used'}</span>
              <b class="dg-row"><Icon name="key" size={15}/>{game.zd.keys} left</b>
            {/if}
          </div>
        {/if}
        <div class="actions">
          <button type="button" class={canAgain ? 'dg-secondary' : 'dg-primary'} bind:this={button} onclick={done}>Continue</button>
          {#if canAgain}<button type="button" class="dg-primary" onclick={again}>{won ? 'Run again' : 'Try again'} <Icon name="arrow" size={17}/></button>{/if}
        </div>
      </section>
    {/if}
  </div>
</div>

<style>
  .dg-run { flex: 1; position: relative; overflow-y: auto; scrollbar-width: thin; background: var(--base); isolation: isolate; }
  .dg-run::before { content: ''; position: absolute; z-index: -1; inset: 0 0 auto; height: 85%; background: linear-gradient(#0a1024bc,#0c142b94 28%,var(--base) 84%),var(--art) center top / cover; }
  .wrap { display: flex; flex-direction: column; min-height: 100%; padding-block: var(--safe-t) calc(20px + var(--safe-b)); }
  .top { min-height: 52px; }
  .speed { color: var(--mist); min-width: 46px; }
  header { text-align: center; padding-top: min(4dvh,34px); }
  h1 { font-size: clamp(32px,9.5cqw,42px); text-shadow: 0 2px 6px var(--bg); }
  header p { margin-top: 6px; color: var(--gold); font-weight: 750; }
  header p.success,.dg-split strong { color: var(--teal); }
  header p.loss { color: var(--enemy); }
  .path { padding-block: 0; margin: min(4dvh,28px) 0; display: flex; justify-content: center; list-style: none; }
  li { flex: 1; display: grid; place-items: center; position: relative; color: #b6c6df; }
  li::before,li::after { content: ''; width: 50%; height: 1px; background: currentColor; position: absolute; opacity: .6; }
  li::before { left: 0; } li::after { right: 0; }
  li:first-child::before,li:last-child::after { display: none; }
  li span { display: grid; place-items: center; font-weight: 700; width: 28px; height: 28px; border: 1px solid currentColor; background: #101933; border-radius: 50%; z-index: 1; }
  li.guard { color: var(--enemy); }
  li.clear { color: var(--teal); }
  li.here span { border-color: #ffecb3; color: #221523; background: var(--action); box-shadow: 0 0 0 3px #14223a,0 0 0 4px var(--rim),0 0 21px #ffe6aa69; }
  canvas { flex: none; width: 100%; height: clamp(146px,min(53cqw,26dvh),230px); border-block: 1px solid var(--rim); }
  canvas.dim { filter: grayscale(.6) brightness(.7); }
  section { padding-top: 20px; }
  .live,.receipt { display: flex; flex: 1; flex-direction: column; }
  .hp { background: var(--edge); height: 8px; border-radius: 3px; margin-top: 9px; overflow: hidden; }
  .hp i { display: block; height: 100%; background: var(--teal); }
  .boss { justify-content: center; gap: 12px; margin: auto; padding-block: 20px; }
  .boss img { width: 58px; height: 58px; object-fit: contain; }
  .boss b,.find b { display: block; font: 600 22px/1.1 var(--f-title); }
  .live button { width: 100%; }
  .receipt { gap: 14px; }
  .prizes,.actions { display: grid; grid-auto-columns: minmax(0,1fr); grid-auto-flow: column; gap: 9px; }
  .prizes span { display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 4px; padding: 11px 2px; color: var(--muted); font-size: 12px; text-align: center; border: 1px solid var(--edge); border-radius: 7px; background: #14213b; }
  .prizes b { font-size: 14px; color: var(--ink); }
  .cost { color: var(--mist); padding-block: 11px; border-top: 1px solid var(--rule); }
  .actions { margin-top: auto; }
  .find { padding: 12px; gap: 13px; border: 1px solid var(--rim); background: linear-gradient(120deg,#383049,#131f3b); border-radius: 8px; }
  .find img { width: 42px; }
  .find small,.pack { color: var(--gold); }
  .find b { margin-block: 3px; }
  .kept { border-color: var(--rule); background: var(--panel); }
  .kept small,.kept p { color: var(--muted); font-size: 12px; }
  @media (max-height: 720px) { header { padding-top: 0; } .path { margin: 15px 0; } .top { min-height: 44px; } section { padding-top: 12px; } .receipt { gap: 9px; } }
</style>
