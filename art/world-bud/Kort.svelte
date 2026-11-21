<script lang="ts">
  // Bud 4 · Kort og liste: kortet bliver til et billede, der kan være på skærmen (det trækkes ikke rundt), med nummererede nåle.
  // Listen under kortet har samme numre og det vigtigste om hver zone. Et tryk på en nål eller en række åbner zonen.
  // World 2 har ikke noget tegnet kort, så den viser, hvad buddet koster: hver world skal have sit eget kort.
  import SpriteIcon from '../../src/ui/SpriteIcon.svelte';
  import { MAP_H, MAP_W, SPOTS, WARDEN_SPOT, worldMap } from '../../src/ui/art/worldmap';
  import Bits from './Bits.svelte';
  import { bossPct, heroesIn, model, type WorldVM } from './model.svelte';

  let { w }: { w: WorldVM } = $props();
  /** Kortet vises i et udsnit, så det kan være på skærmen: øen uden det meste af havet. */
  const CROP = { x: 20, y: 30, w: 260, h: 320 };
  let canvas: HTMLCanvasElement | undefined = $state();
  const hasMap = $derived(!w.placeholder);

  $effect(() => {
    const cv = canvas, x = cv?.getContext('2d');
    if (!cv || !x || !hasMap) return;
    const open = w.zones.filter(z => z.open).map(z => z.id);
    const defeated = [...w.zones.map(z => z.boss), w.warden].filter(b => b.status === 'defeated').map(b => b.id);
    cv.width = CROP.w; cv.height = CROP.h;
    x.drawImage(worldMap(open, defeated).canvas, -CROP.x, -CROP.y);
  });
  const at = (p: readonly [number, number]) => `left:${((p[0] - CROP.x) / CROP.w) * 100}%;top:${((p[1] - CROP.y) / CROP.h) * 100}%`;
  const stateOf = (z: WorldVM['zones'][number]) => (!z.open ? 'locked' : z.boss.status === 'defeated' ? 'done' : z.boss.status === 'ready' ? 'ready' : 'open');
</script>

{#if hasMap}
  <div class="map" style="aspect-ratio:{CROP.w}/{CROP.h}">
    <canvas bind:this={canvas} aria-label="Map of {w.name}"></canvas>
    {#each w.zones as z, i (z.id)}
      {@const s = SPOTS[z.id]}
      {#if s}
        <button type="button" class="pin {stateOf(z)}" style={at(s.center)} disabled={!z.open} aria-label={z.name} onclick={() => (model.sheet = { zone: z.id })}>
          <b>{i + 1}</b>
          <span class="who"><Bits kind="pips" heroes={heroesIn(z)} /></span>
        </button>
      {/if}
    {/each}
    <button type="button" class="pin wpin {w.warden.status}" style={at(WARDEN_SPOT.center)} disabled={w.warden.status === 'locked'} aria-label={w.warden.name}
      onclick={() => (model.sheet = { boss: w.warden.id })}><b>W</b></button>
  </div>
{:else}
  <div class="map nomap">
    <p><b>{w.name} has no map yet.</b><br>Each world needs its own drawn map in this version. Until then, the list is all there is.</p>
  </div>
{/if}

<div class="rows">
  {#each w.zones as z, i (z.id)}
    <button type="button" class="r {stateOf(z)}" disabled={!z.open} onclick={() => (model.sheet = { zone: z.id })}>
      <i class="n">{i + 1}</i>
      <span class="t">
        <b>{z.name}</b>
        {#if !z.open}<small>{z.lock}</small>
        {:else}
          <span class="drops">{#each z.mobs as m (m.id)}<Bits kind="drop" slot={m.slot} tier={m.tier} />{/each}</span>
        {/if}
      </span>
      <Bits kind="pips" heroes={heroesIn(z)} />
      {#if z.open}
        <span class="bs" class:done={z.boss.status === 'defeated'} class:ready={z.boss.status === 'ready'}>
          <SpriteIcon id={z.boss.art} scale={1} />
          {z.boss.status === 'defeated' ? '✓' : z.boss.status === 'ready' ? 'Ready' : Math.round(bossPct(z.boss) * 100) + '%'}
        </span>
        <span class="chev" aria-hidden="true">›</span>
      {/if}
    </button>
  {/each}
  <button type="button" class="r {w.warden.status === 'locked' ? 'locked' : 'open'}" disabled={w.warden.status === 'locked'} onclick={() => (model.sheet = { boss: w.warden.id })}>
    <i class="n">W</i>
    <span class="t"><b>{w.warden.name}</b><small>{w.warden.status === 'locked' ? 'Beyond the last zone' : w.warden.status === 'defeated' ? 'Defeated' : 'Warden'}</small></span>
    {#if w.warden.status !== 'locked'}<span class="chev" aria-hidden="true">›</span>{/if}
  </button>
</div>

<style>
  .map { position: relative; width: 72%; align-self: center; border: 1.5px solid var(--ink); border-radius: 12px; overflow: hidden; background: #1c2f5c; }
  .map canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; }
  .nomap { width: 100%; aspect-ratio: 16 / 7; display: grid; place-items: center; padding: 14px; text-align: center; border-style: dashed; border-color: var(--rule); background: none; }
  .nomap p { margin: 0; font-size: 13px; color: var(--muted); text-wrap: pretty; }
  .nomap b { color: var(--ink); }
  .pin { position: absolute; transform: translate(-50%, -50%); width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: var(--ink); color: var(--bg); border: 3px solid var(--bg); cursor: pointer; padding: 0; }
  .pin b { font: 700 14px var(--f-mono); }
  .pin.done { background: var(--hero); }
  .pin.ready { background: var(--accent); }
  .pin.locked { background: var(--bg); color: var(--muted); border: 2px dashed var(--rule); cursor: default; }
  .wpin { background: var(--enemy); }
  .wpin.defeated { background: var(--hero); }
  .who { position: absolute; top: -9px; right: -12px; }

  .rows { display: flex; flex-direction: column; gap: 6px; }
  .r { display: flex; align-items: center; gap: 10px; text-align: left; padding: 8px 10px; background: var(--surface); border: 1.5px solid var(--ink); border-radius: 11px; cursor: pointer; }
  .r.locked { background: none; border: 1.5px dashed var(--rule); cursor: default; }
  .n { flex: none; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font: 700 11px var(--f-mono); font-style: normal; background: var(--ink); color: var(--bg); }
  .r.done .n { background: var(--hero); }
  .r.ready .n { background: var(--accent); }
  .r.locked .n { background: none; color: var(--muted); border: 1.5px dashed var(--rule); }
  .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .t b { font: 700 13px var(--f-mono); }
  .r.locked .t b { color: var(--muted); }
  .t small { font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
  .drops { display: flex; gap: 8px; }
  .bs { display: inline-flex; align-items: center; gap: 4px; font: 700 10px var(--f-mono); color: var(--enemy); white-space: nowrap; }
  .bs.done { color: var(--hero); }
  .bs.ready { color: var(--on-accent); background: var(--accent); border-radius: 7px; padding: 2px 6px; }
  .chev { font: 700 16px var(--f-mono); color: var(--accent); }
</style>
