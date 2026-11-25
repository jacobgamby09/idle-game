<script lang="ts">
  // En mob eller boss som lille pixel-figur, fx i Zones-listen. `shape` viser den som en mørk silhuet (en mob, der ikke er åben endnu),
  // og `rare` viser den som en Elite eller en Golden Mob med sit skær.
  import type { RareKind } from '../core/index';
  import { enemyArt, silhouetteArt } from './art/sprites';

  let { id, scale = 2, shape = false, rare = null }: { id: string; scale?: number; shape?: boolean; rare?: RareKind | null } = $props();
  let canvas: HTMLCanvasElement;
  const art = $derived(enemyArt(id, shape ? null : rare));
  /** Skæret er én pixel større hele vejen rundt. */
  const pad = $derived(art.aura ? 1 : 0);

  $effect(() => {
    const a = art, p = pad, x = canvas.getContext('2d');
    if (!x) return;
    canvas.width = a.size + p * 2;
    canvas.height = a.size + p * 2;
    x.clearRect(0, 0, canvas.width, canvas.height);
    if (a.aura) { x.globalAlpha = .7; x.drawImage(a.aura[0]!, 0, 0); x.globalAlpha = 1; }
    x.drawImage(shape ? silhouetteArt(id) : a.frames[0]!, p, p);
  });
</script>

<canvas bind:this={canvas} style="width:{(art.size + pad * 2) * scale}px;height:{(art.size + pad * 2) * scale}px" aria-hidden="true"></canvas>

<style>
  canvas { image-rendering: crisp-edges; image-rendering: pixelated; flex: none; display: block; }
</style>
