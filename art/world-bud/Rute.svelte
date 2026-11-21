<script lang="ts">
  // Bud 2 · Rute: worlden som én rejse ned ad skærmen. Zoner er stop på ruten, og bosserne er portene imellem dem.
  // Det, der er klaret, er mint, og det, der er låst, er stiplet. Et tryk på et stop eller en port åbner et ark.
  import SpriteIcon from '../../src/ui/SpriteIcon.svelte';
  import Bits from './Bits.svelte';
  import { bossPct, heroesAt, heroesIn, model, type BossVM, type WorldVM } from './model.svelte';

  let { w }: { w: WorldVM } = $props();
  const next = $derived(model.worlds[model.worlds.indexOf(w) + 1]);
  const pct = (b: BossVM) => Math.round(bossPct(b) * 100);
</script>

{#snippet gate(b: BossVM)}
  <button type="button" class="stop gate {b.status}" disabled={b.status === 'locked'} onclick={() => (model.sheet = { boss: b.id })}>
    <span class="rail"><i class="dia"></i></span>
    <span class="g-body">
      <SpriteIcon id={b.art} scale={1} />
      <b>{b.name}</b>
      {#if b.status === 'defeated'}<em class="ok">Defeated ✓</em>
      {:else if b.status === 'ready'}<em class="rdy">Challenge ›</em>
      {:else if b.status === 'requirements'}<span class="bar"><i style="width:{pct(b)}%"></i></span><em>{pct(b)}%</em>
      {:else}<em>Locked</em>{/if}
    </span>
  </button>
{/snippet}

<div class="route">
  {#each w.zones as z, i (z.id)}
    <button type="button" class="stop zone" class:locked={!z.open} class:done={z.boss.status === 'defeated'} disabled={!z.open} onclick={() => (model.sheet = { zone: z.id })}>
      <span class="rail"><i class="dot">{i + 1}</i></span>
      <span class="z-body">
        <span class="pic"><Bits kind="scene" biome={z.biome} h={17} dim={!z.open} /></span>
        <span class="z-row">
          <b>{z.name}</b>
          <Bits kind="pips" heroes={heroesIn(z)} />
          {#if !z.open}<small>{z.lock}</small>{/if}
        </span>
        {#if z.open}
          <span class="minis">
            {#each z.mobs as m (m.id)}
              <span class="mini {m.diff[model.hero]}" class:here={heroesAt(m.id).length > 0}>
                <SpriteIcon id={m.art} scale={1} />
                <Bits kind="drop" slot={m.slot} tier={m.tier} />
              </span>
            {/each}
          </span>
        {/if}
      </span>
    </button>
    {@render gate(z.boss)}
  {/each}

  {@render gate(w.warden)}

  {#if next}
    <button type="button" class="stop end" class:locked={!next.open} onclick={() => (model.world = model.worlds.indexOf(next))}>
      <span class="rail"><i class="dot">›</i></span>
      <span class="e-body"><b>{next.name}</b><small>{next.open ? `${next.zones.length} zones` : next.lock}</small></span>
    </button>
  {/if}
</div>

<style>
  .route { display: flex; flex-direction: column; }
  .stop { position: relative; display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 10px; align-items: center; text-align: left; background: none; border: 0; padding: 5px 0; cursor: pointer; }
  .stop:disabled { cursor: default; }
  /* Ruten: en streg gennem hvert stop. Mint, hvor man har været, og stiplet, hvor der er låst. */
  .rail { align-self: stretch; display: grid; place-items: center; position: relative; }
  .rail::before { content: ""; position: absolute; top: -5px; bottom: -5px; left: 50%; width: 0; border-left: 3px solid var(--ink); transform: translateX(-1.5px); }
  .stop:first-child .rail::before { top: 50%; }
  .stop:last-child .rail::before { bottom: 50%; }
  .zone.done .rail::before, .gate.defeated .rail::before { border-left-color: var(--hero); }
  .zone.locked .rail::before, .gate.locked .rail::before, .end.locked .rail::before { border-left: 3px dashed var(--rule); }
  .dot { position: relative; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font: 700 12px var(--f-mono); font-style: normal; background: var(--ink); color: var(--bg); border: 3px solid var(--bg); box-sizing: content-box; }
  .zone.done .dot { background: var(--hero); }
  .locked .dot { background: var(--bg); color: var(--muted); border: 2px dashed var(--rule); }
  .dia { position: relative; width: 14px; height: 14px; transform: rotate(45deg); background: var(--enemy); border: 3px solid var(--bg); box-sizing: content-box; }
  .gate.defeated .dia { background: var(--hero); }
  .gate.ready .dia { background: var(--accent); }
  .gate.locked .dia { background: var(--bg); border: 2px dashed var(--rule); }

  .z-body { display: flex; flex-direction: column; gap: 6px; padding: 8px; background: var(--surface); border: 1.5px solid var(--ink); border-radius: 12px; min-width: 0; }
  .zone.locked .z-body { background: transparent; border: 1.5px dashed var(--rule); }
  .pic { border-radius: 6px; overflow: hidden; }
  .z-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .z-row b { font: 700 14px var(--f-mono); }
  .z-row small { font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin-left: auto; }
  .locked .z-row b { color: var(--muted); }
  .minis { display: flex; gap: 6px; }
  .mini { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 4px; background: var(--bg); border-radius: 8px; border-bottom: 3px solid var(--rule); }
  .mini.easy { border-bottom-color: var(--hero); } .mini.fair { border-bottom-color: var(--ink); } .mini.hard { border-bottom-color: var(--gold); } .mini.deadly { border-bottom-color: var(--enemy); }
  .mini.here { outline: 1.5px solid var(--hero); outline-offset: -1.5px; }

  .g-body { display: flex; align-items: center; gap: 8px; min-width: 0; font: 600 12px var(--f-mono); }
  .g-body b { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .g-body em { font-style: normal; font-size: 10px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin-left: auto; white-space: nowrap; }
  .g-body em.ok { color: var(--hero); }
  .g-body em.rdy { color: var(--on-accent); background: var(--accent); border-radius: 7px; padding: 4px 8px; }
  .gate.locked .g-body { color: var(--muted); }
  .bar { flex: 1; min-width: 30px; height: 5px; background: var(--rule); border-radius: 3px; overflow: hidden; margin-left: auto; }
  .bar i { display: block; height: 100%; background: var(--enemy); }
  .bar + em { margin-left: 0; }

  .e-body { display: flex; align-items: baseline; gap: 10px; padding: 10px 12px; border: 1.5px solid var(--accent); border-radius: 12px; }
  .e-body b { font: 700 14px var(--f-mono); color: var(--accent); }
  .e-body small { font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
  .end.locked .e-body { border: 1.5px dashed var(--rule); }
  .end.locked .e-body b { color: var(--muted); }
</style>
