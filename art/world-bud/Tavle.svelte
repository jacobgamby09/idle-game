<script lang="ts">
  // Bud 3 · Tavle: hele worlden som ét skema. En række pr. zone og en celle pr. mob og boss, så alt kan ses uden at åbne noget.
  // Cellens kant er sværhedsgraden for den valgte helt, og "Find gear" fremhæver de mobs, der dropper et bestemt slot.
  import { SLOTS, type SlotId } from '../../src/core/index';
  import Icon from '../../src/ui/Icon.svelte';
  import SpriteIcon from '../../src/ui/SpriteIcon.svelte';
  import Bits, { SLOT_ICON } from './Bits.svelte';
  import { bossPct, heroesAt, model, type BossVM, type WorldVM } from './model.svelte';

  let { w }: { w: WorldVM } = $props();
  /** Kolonner efter de åbne zoner, så en låst zone med flere mobs ikke giver tomme celler. */
  const cols = $derived(Math.max(3, ...w.zones.filter(z => z.open).map(z => z.mobs.length)));
  let find = $state<SlotId | null>(null);
  const hero = $derived(model.heroes[model.hero]!);
  const mark = (b: BossVM) => (b.status === 'defeated' ? '✓' : b.status === 'ready' ? '!' : b.status === 'locked' ? '' : Math.round(bossPct(b) * 100) + '%');
</script>

<div class="find" role="group" aria-label="Find gear">
  <span>Find gear</span>
  <button type="button" aria-pressed={find === null} onclick={() => (find = null)}>All</button>
  {#each SLOTS as sl (sl.id)}
    <button type="button" aria-pressed={find === sl.id} aria-label={sl.item} onclick={() => (find = find === sl.id ? null : sl.id)}><Icon name={SLOT_ICON[sl.id]!} size={15} /></button>
  {/each}
</div>

<div class="board" style="--cols:{cols}">
  {#each w.zones as z, i (z.id)}
    <div class="row" class:locked={!z.open}>
      <button type="button" class="zn" disabled={!z.open} onclick={() => (model.sheet = { zone: z.id })}>
        <b>{z.name}</b>
        <small>{!z.open ? 'Locked' : z.boss.status === 'defeated' ? 'Cleared' : `Zone ${i + 1}`}</small>
      </button>
      {#if z.open}
        {#each z.mobs as m (m.id)}
          <button type="button" class="cell {m.diff[model.hero]}" class:off={find !== null && m.slot !== find} class:here={hero.at === m.id}
            aria-label="{m.name}, {m.diff[model.hero]}" onclick={() => (model.sheet = { mob: m.id })}>
            <span class="who"><Bits kind="pips" heroes={heroesAt(m.id)} /></span>
            <SpriteIcon id={m.art} scale={2} />
            <Bits kind="drop" slot={m.slot} tier={m.tier} />
          </button>
        {/each}
        {#each { length: cols - z.mobs.length } as _, k (k)}<span class="cell none"></span>{/each}
        <button type="button" class="cell bossc {z.boss.status}" class:off={find !== null} aria-label="{z.boss.name}, {z.boss.status}" onclick={() => (model.sheet = { boss: z.boss.id })}>
          <SpriteIcon id={z.boss.art} scale={1} />
          <b>{mark(z.boss)}</b>
        </button>
      {:else}
        <span class="lock" style="grid-column: span {cols + 1}">{z.lock}</span>
      {/if}
    </div>
  {/each}
  <div class="row" class:locked={w.warden.status === 'locked'}>
    <span class="zn"><b>Warden</b><small>World {w.id}</small></span>
    <button type="button" class="cell bossc wide {w.warden.status}" style="grid-column: span {cols + 1}" disabled={w.warden.status === 'locked'}
      onclick={() => (model.sheet = { boss: w.warden.id })}>
      <SpriteIcon id={w.warden.art} scale={1} />
      <b>{w.warden.name} {mark(w.warden)}</b>
    </button>
  </div>
</div>

<p class="legend">
  <span>For {hero.name}:</span>
  <i class="easy"></i>Easy <i class="fair"></i>Fair <i class="hard"></i>Hard <i class="deadly"></i>Deadly
</p>

<style>
  .find { display: flex; align-items: center; gap: 6px; }
  .find span { font: 600 10px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); margin-right: 2px; }
  .find button { display: grid; place-items: center; min-width: 34px; height: 30px; padding: 0 8px; border-radius: 8px; border: 1.5px solid var(--rule); background: var(--surface); font: 700 11px var(--f-mono); cursor: pointer; }
  .find button[aria-pressed="true"] { background: var(--ink); color: var(--bg); border-color: var(--ink); }

  .board { display: flex; flex-direction: column; gap: 6px; }
  .row { display: grid; grid-template-columns: 66px repeat(var(--cols), minmax(0, 1fr)) minmax(0, 1fr); gap: 5px; align-items: stretch; }
  .zn { display: flex; flex-direction: column; justify-content: center; min-width: 0; text-align: left; background: none; border: 0; padding: 0; cursor: pointer; }
  .zn:disabled { cursor: default; }
  .zn b { font: 700 12px var(--f-mono); overflow: hidden; text-overflow: ellipsis; }
  .zn small { font: 600 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
  .locked .zn b { color: var(--muted); }
  .cell { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-width: 0; padding: 7px 2px 5px; background: var(--surface); border: 1.5px solid var(--rule); border-bottom: 4px solid var(--rule); border-radius: 9px; cursor: pointer; transition: opacity .12s; }
  .cell.easy { border-bottom-color: var(--hero); } .cell.fair { border-bottom-color: var(--ink); } .cell.hard { border-bottom-color: var(--gold); } .cell.deadly { border-bottom-color: var(--enemy); }
  .cell.here { border-color: var(--hero); }
  .cell.off { opacity: .22; }
  .cell.none { background: none; border: 1.5px dashed var(--rule); cursor: default; opacity: .4; }
  .who { position: absolute; top: -5px; right: -3px; }
  .bossc { border-color: var(--enemy); border-bottom-color: var(--enemy); color: var(--enemy); }
  .bossc b { font: 700 10px var(--f-mono); }
  .bossc.defeated { border-color: var(--rule); border-bottom-color: var(--hero); color: var(--hero); }
  .bossc.ready { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  .bossc.wide { flex-direction: row; gap: 8px; padding: 8px; }
  .bossc.locked { border: 1.5px dashed var(--rule); color: var(--muted); background: none; cursor: default; }
  .lock { display: flex; align-items: center; padding: 10px; border: 1.5px dashed var(--rule); border-radius: 9px; font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }

  .legend { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; font: 600 10px var(--f-mono); color: var(--muted); }
  .legend i { width: 14px; height: 4px; border-radius: 2px; margin-left: 6px; }
  .legend .easy { background: var(--hero); } .legend .fair { background: var(--ink); } .legend .hard { background: var(--gold); } .legend .deadly { background: var(--enemy); }
</style>
