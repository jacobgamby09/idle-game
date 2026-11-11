<script lang="ts">
  // Viser et lille stykke pixel art (et lærred fra art/sprites.ts) i UI'et, skaleret op uden udjævning.
  let { src, scale = 2 }: { src: HTMLCanvasElement; scale?: number } = $props();

  let cv: HTMLCanvasElement;
  $effect(() => {
    cv.width = src.width;
    cv.height = src.height;
    const x = cv.getContext('2d');
    if (!x) return;
    x.clearRect(0, 0, cv.width, cv.height);
    x.drawImage(src, 0, 0);
  });
</script>

<canvas bind:this={cv} style="width:{src.width * scale}px;height:{src.height * scale}px" aria-hidden="true"></canvas>

<style>
  canvas { display: block; flex: none; image-rendering: crisp-edges; image-rendering: pixelated; }
</style>
