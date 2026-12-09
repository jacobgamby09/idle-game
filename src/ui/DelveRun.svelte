<script lang="ts">
  // Et run i en Zone Dungeon, som spilleren selv har startet, fylder hele skærmen, som et forsøg i The Spire (28. nov. 2026):
  // banen, heltens Health, de fem rum og bossen som ruder, og Retreat. Når runnet er slut, står lootet her: Gold, Scrolls, gearet,
  // og det sjældne (en Relic eller en Keystone). Dør helten, er ingen Key brugt. Spillet kører videre imens, så de andre helte farmer.
  // Runs på Auto-Repeat kører ikke her, men på heltens kort på Overview.
  // Når runnet er slut, fryser banen (version 73): kernen sender helten tilbage til sin mob med det samme, og den kamp må ikke ses her.
  // Banen tegnes derfor fra et billede af helten, som den stod, da runnet sluttede, slut-effekterne spilles færdige, og så står billedet stille.
  import { onMount } from 'svelte';
  import { KEYSTONES, LOOP2, RELICS, SHARDS, rollOf, canEnterDelve, zdFree, zdRoomCount, dungeonFoe, enterDelve, fmt, heroStats, leaveDelve, parseItem, zdDef, type GameEvent, type Hero } from '../core/index';
  import { drawLane, laneBusy, laneMute } from './battle/lane';
  import { SPEEDS, emit, game, go, onEvent, onFrame, save, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import { hdIconUrl } from './art/hd';
  import { itemName, keystoneText, relicLine, relicText, stoneLine, tierClass } from './labels';
  import RollStat from './RollStat.svelte';

  const run = ui.delve!;
  const d = zdDef(run.id);
  /** Rum før bossen (fem, og tre i Mossy Burrow), og ruderne under banen: et pr. rum og bossen. */
  const count = zdRoomCount(run.id), rooms = count + 1;
  const free = zdFree(run.id);
  const hero = $derived(game.heroes.find(h => h.id === run.hero) ?? game.heroes[0]!);
  const inside = $derived(hero.fight.delve === run.id);
  let room = $state(1);
  $effect(() => { if (inside && (hero.fight.room ?? 0) > 0) room = hero.fight.room!; });
  const foe = $derived(inside ? dungeonFoe(hero.fight) : null);

  let canvas: HTMLCanvasElement;
  let over = $state(false);
  let left = $state(false);
  /** Udfaldet, som kernen meldte det. Uden en hændelse (fanen var skjult) vises kun, at runnet er slut. */
  let end = $state<(GameEvent & { t: 'delve' }) | null>(null);
  const won = $derived(!!end?.won);
  let freeze = 0;
  let button: HTMLButtonElement | undefined = $state();

  /** Helten, som den stod, da runnet sluttede: faldet, eller stående i det tomme rum. Banen tegnes herfra, når runnet er slut. */
  let frozen: Hero | null = null;
  function finish(e?: GameEvent & { t: 'delve' }) {
    if (over) return;
    over = true;
    end = e ?? null;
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
        if (settled) return;
        drawLane(canvas, game, frozen ?? hero, true, d.id);
        // Slut-effekterne (gnister, mønter, "DUNGEON CLEARED") spilles færdige, og så står billedet stille. Loftet er en sikring.
        const now = performance.now();
        if (now >= freeze && (!laneBusy(run.hero) || now >= freeze + 3000)) settled = true;
      }),
      onEvent(e => { if (e.t === 'delve' && e.hero === run.hero) finish(e); }),
    ];
    return () => { offs.forEach(off => off()); laneMute(run.hero, false); };
  });
  $effect(() => { if (!inside) finish(); });
  $effect(() => { if (over) button?.focus(); });

  const hp = $derived(Math.max(0, Math.min(1, hero.fight.hp / heroStats(game, hero).maxHp)));
  function retreat() {
    left = true;
    const ev: GameEvent[] = [];
    if (leaveDelve(game, hero, ev)) ev.forEach(emit);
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
</script>

<div class="run">
  <button type="button" class="tag" title="Test speed (only for testing)" onclick={cycleSpeed}>Speed ×{ui.speed}</button>

  <header>
    <span class="kick">Dungeon</span>
    {#if over && won}<b class="win">{d.name} cleared!</b>{:else}<b>{d.name}</b>{/if}
    <span class="who" class:good={over && won}>
      {#if !over}{hero.name} · {foe?.guard ? 'Boss' : `Room ${room}/${count}`}
      {:else if won}{free ? 'No Key needed' : end?.free ? 'The Key was spared' : 'One Key used'}
      {:else if left}{hero.name} left{free ? '' : ' · no Key used'}
      {:else if end}{hero.name} fell {end.room >= count ? 'to the Boss' : `in room ${end.room + 1}`}{free ? '' : ' · no Key used'}
      {:else}The run is over{/if}
    </span>
  </header>

  <canvas bind:this={canvas} class:dim={over && !won} aria-label="{hero.name} fighting in {d.name}"></canvas>

  {#if !over}
    <div class="life">
      <div class="row"><span>Health</span><b>{Math.round(hp * 100)}%</b></div>
      <div class="meter hp" role="img" aria-label="Health {Math.round(hp * 100)}%"><i style="width:{hp * 100}%"></i></div>
      <ol class="stretch" style="grid-template-columns:repeat({rooms}, minmax(0, 1fr))" aria-label="Room {room} of {rooms}">
        {#each { length: rooms } as _, i (i)}
          <li class:done={i + 1 < room} class:now={i + 1 === room} class:guard={i + 1 === rooms} title={i + 1 === rooms ? 'Boss' : `Room ${i + 1}`}></li>
        {/each}
      </ol>
      <button type="button" class="out" onclick={retreat}>Retreat</button>
    </div>
  {:else}
    <div class="result" class:victory={won} aria-live="polite">
      {#if won && end}
        {#if end.keystone}
          {@const k = KEYSTONES.find(x => x.id === end!.keystone)!}
          {@const kSrc = hdIconUrl('keystone-' + k.id)}
          <!-- Version 91: det rullede tal med hele intervallet. Et bedre fund viser tallet før og efter, og et ringere viser det, man beholdt. -->
          {@const st = end.stone}
          <div class="chase stone" class:dull={st && !st.best}>{#if kSrc}<img class="chase-ic" src={kSrc} alt="" />{:else}<Icon name="keystone" size={22} />{/if}<span>
            {#if st}
              <small>{!st.best ? 'Keystone · kept yours' : st.was !== undefined ? 'New best!' : 'Keystone found'}</small><b>{k.name}</b>
              <em><RollStat line={stoneLine(game, k.id, st.best ? st.q : rollOf(game, k.id))} was={st.best && st.was !== undefined ? stoneLine(game, k.id, st.was).val : ''} /></em>
              {#if !st.best}<em class="salv">This one rolled {stoneLine(game, k.id, st.q).val} and became Scrolls</em>{/if}
            {:else}
              <small>Keystone found</small><b>{k.name}</b><em>{keystoneText(k.id)}</em>
            {/if}
          </span></div>
        {/if}
        {#each end.relics as r (r.id)}
          {@const def = RELICS.find(x => x.id === r.id)!}
          {@const rSrc = hdIconUrl('relic-' + r.id)}
          <div class="chase" class:dull={r.q !== undefined && !r.best}>{#if rSrc}<img class="chase-ic" src={rSrc} alt="" />{:else}<Icon name="relic" size={22} />{/if}<span>
            {#if r.q !== undefined}
              <small>{!r.best ? 'Relic · kept yours' : r.was !== undefined ? 'New best!' : 'Relic found'}</small><b>{def.name}</b>
              <em><RollStat line={relicLine(r.id, r.best ? r.q : rollOf(game, r.id))} was={r.best && r.was !== undefined ? relicLine(r.id, r.was).val : ''} /></em>
              {#if !r.best}<em class="salv">This one rolled {relicLine(r.id, r.q).val} and became Scrolls</em>{/if}
            {:else}
              <small>{r.level === 1 ? 'Relic found' : 'Relic'}</small><b>{def.name} · Lv {r.level}/{def.max}</b><em>{relicText(r.id, r.level)}</em>
            {/if}
          </span></div>
        {/each}
        <dl>
          <div><dt>Gold</dt><dd class="gd">+{fmt(end.gold)}</dd></div>
          {#if gear}<div><dt>Gear</dt><dd class={tierClass(gear.tier)}>{itemName(gear.slot, gear.tier)}</dd></div>{/if}
          {#if end.scrolls > 0}<div><dt>Scrolls</dt><dd class="sc">+{end.scrolls}</dd></div>{/if}
          {#if end.shard}<div><dt>Shard</dt><dd>{SHARDS.find(x => x.id === end!.shard)!.name} Shard</dd></div>{/if}
          {#if !free}<div><dt>Keys left</dt><dd>{game.zd.keys}</dd></div>{/if}
        </dl>
      {:else}
        <dl>
          {#if end}<div><dt>Rooms cleared</dt><dd>{Math.min(end.room, count)}/{count}</dd></div>{/if}
          {#if !free}<div><dt>Keys left</dt><dd>{game.zd.keys}</dd></div>{/if}
        </dl>
      {/if}
      <div class="btns">
        <button type="button" class="btn" class:primary={!canAgain} bind:this={button} onclick={done}>Continue</button>
        {#if canAgain}<button type="button" class="btn primary" onclick={again}>{won ? 'Run again' : 'Try again'}</button>{/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .run { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 18px; padding: calc(24px + var(--safe-t)) var(--gutter-r) calc(24px + var(--safe-b)) var(--gutter-l); background: #0f0a1d; overflow-y: auto; }
  .tag { position: absolute; top: calc(10px + var(--safe-t)); right: var(--gutter-r); font: 600 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); background: none; border: 1px dashed var(--rule); border-radius: 6px; padding: 3px 6px; cursor: pointer; }
  header { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
  .kick { font: 700 11px var(--f-mono); letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
  header b { font: 700 24px var(--f-mono); font-stretch: 112.5%; }
  header b.win { color: var(--hero); text-transform: uppercase; letter-spacing: .04em; animation: pop .5s cubic-bezier(.2, 1.6, .4, 1); }
  @keyframes pop { from { transform: scale(.8); opacity: 0; } }
  .who { font: 600 12px var(--f-mono); color: var(--muted); }
  .who.good { color: var(--hero); }
  canvas { display: block; width: 100%; height: 136px; border: 1.5px solid var(--key); border-radius: 12px; transition: filter .8s ease; }
  canvas.dim { filter: saturate(.3) brightness(.6); }
  .chase-ic { width: 28px; height: 28px; flex: none; object-fit: contain; image-rendering: pixelated; }

  .life, .result { min-height: 170px; display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; }
  .row span { font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .row b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .meter.hp i { display: block; height: 100%; background: var(--hero); transition: width .12s linear; }
  .stretch { list-style: none; margin: 4px 0 0; padding: 0; display: grid; gap: 4px; }
  .stretch li { height: 12px; border-radius: 3px; background: var(--rule); }
  .stretch li.guard { background: none; border: 1.5px solid var(--enemy); }
  .stretch li.done { background: var(--hero); border: 0; }
  .stretch li.now { background: var(--ink); }
  .stretch li.now.guard { background: var(--enemy); }
  .out { align-self: center; margin-top: 6px; font: 600 12px var(--f-mono); color: var(--muted); background: none; border: 1px solid var(--rule); border-radius: 8px; padding: 7px 16px; cursor: pointer; }

  .result { align-items: stretch; animation: in .7s ease-out; }
  @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  .chase { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 1.5px solid var(--hero); border-radius: 12px; color: var(--hero); background: var(--surface); }
  .chase.stone { border-color: var(--gold); color: var(--gold); }
  .chase span { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .chase small { font: 700 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; }
  .chase b { font: 700 15px var(--f-mono); color: var(--ink); }
  .chase em { font-style: normal; font-size: 13px; color: var(--ink); text-wrap: pretty; }
  .chase em.salv { font-size: 11px; color: var(--muted); }
  /* Et fund, der ikke var bedre end det, man har: kortet er dæmpet, så et nyt fund og "New best!" er dem, der lyser. */
  .chase.dull { border: 1px solid var(--rule); color: var(--muted); }
  dl { margin: 0; border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; }
  .victory dl { border: 1.5px solid var(--hero); }
  dl div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 9px 12px; border-top: 1px solid var(--rule); }
  dl div:first-child { border-top: 0; }
  dt { font: 600 11px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  dd { margin: 0; font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; text-align: right; }
  dd.gd { color: var(--gold); }
  dd.sc { color: var(--scroll); }
  dd.t1 { color: var(--t1); } dd.t2 { color: var(--t2); } dd.t3 { color: var(--t3); } dd.t4 { color: var(--t4); } dd.t5 { color: var(--t5); }
  .btns { display: flex; justify-content: center; gap: 10px; margin-top: 6px; flex-wrap: wrap; }
  .btns .btn { min-width: 140px; }
  @media (prefers-reduced-motion: reduce) { .result, header b.win { animation: none; } canvas, .meter.hp i { transition: none; } }
</style>
