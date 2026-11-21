<script lang="ts" module>
  // Små dele, som alle fire bud deler: drop-mærket, helte-prikkerne, sværhedsgraden og en stribe af zonens baggrund.
  import type { Difficulty } from '../../src/core/index';
  import type { IconName } from '../../src/ui/Icon.svelte';

  export const SLOT_ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  export const DIFF: Record<Difficulty, string> = { easy: 'Easy', fair: 'Fair', hard: 'Hard', deadly: 'Deadly' };
  export const HERO_COLORS = ['var(--hero)', '#7fb2ff'];
</script>

<script lang="ts">
  import Icon from '../../src/ui/Icon.svelte';
  import { tierClass } from '../../src/ui/labels';
  import { G, LAYER_W, getScene } from '../../src/ui/art/biomes';
  import { model } from './model.svelte';

  let { kind, slot = 'weapon', tier = 1, heroes = [], biome = 'meadow', h = 26, dim = false }: {
    kind: 'drop' | 'pips' | 'scene';
    slot?: string; tier?: number;
    heroes?: number[];
    biome?: string; h?: number; dim?: boolean;
  } = $props();

  /** Zonens baggrund fra banen (himmel og lag), som en stribe i pixel art. */
  function scene(cv: HTMLCanvasElement, p: { biome: string; h: number }) {
    const draw = (q: { biome: string; h: number }) => {
      const W = Math.max(40, Math.ceil(cv.clientWidth / 2)), x = cv.getContext('2d');
      if (!x) return;
      cv.width = W; cv.height = q.h;
      const sc = getScene(q.biome, W), gy = q.h - 5;
      x.imageSmoothingEnabled = false;
      x.drawImage(sc.sky, 0, gy - G);
      for (const L of sc.layers) for (let x0 = 0; x0 < W; x0 += LAYER_W) x.drawImage(L.c, x0, gy - G);
    };
    draw(p);
    return { update: draw };
  }
</script>

{#if kind === 'drop'}
  <span class="dp {tierClass(tier)}"><Icon name={SLOT_ICON[slot]!} size={12} /><b>T{tier}</b></span>
{:else if kind === 'pips'}
  {#if heroes.length}
    <span class="pips">
      {#each heroes as i (i)}
        <i style="background:{HERO_COLORS[i % 2]}" class:me={i === model.hero} title={model.heroes[i]?.name}>{model.heroes[i]?.name[0]}</i>
      {/each}
    </span>
  {/if}
{:else}
  <canvas class="scene" class:dim use:scene={{ biome, h }} style="height:{h * 2}px" aria-hidden="true"></canvas>
{/if}

<style>
  .dp { display: inline-flex; align-items: center; gap: 2px; font: 700 10px var(--f-mono); white-space: nowrap; }
  .dp b { font-weight: 700; }
  .pips { display: inline-flex; gap: 2px; }
  .pips i { width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; font: 700 9px var(--f-mono); font-style: normal; color: var(--on-accent); border: 1.5px solid var(--bg); box-sizing: content-box; }
  .pips i.me { border-color: var(--ink); }
  .scene { display: block; width: 100%; image-rendering: pixelated; }
  .scene.dim { filter: grayscale(.9) brightness(.45); }
</style>
