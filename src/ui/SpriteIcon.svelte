<script lang="ts">
  // En mob eller boss som lille pixel-figur, fx i Zones-listen.
  import { enemyArt } from './art/sprites';

  let { id, scale = 2 }: { id: string; scale?: number } = $props();
  let canvas: HTMLCanvasElement;
  const art = $derived(enemyArt(id));

  $effect(() => {
    const a = art, x = canvas.getContext('2d');
    if (!x) return;
    canvas.width = a.size;
    canvas.height = a.size;
    x.clearRect(0, 0, a.size, a.size);
    x.drawImage(a.frames[0]!, 0, 0);
  });
</script>

<canvas bind:this={canvas} style="width:{art.size * scale}px;height:{art.size * scale}px" aria-hidden="true"></canvas>

<style>
  canvas { image-rendering: crisp-edges; image-rendering: pixelated; flex: none; display: block; }
</style>
