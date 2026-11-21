<script lang="ts">
  // En stribe af zonens baggrund fra banen (himmel og lag) i pixel art, til zonens kort i Zones.
  // Striben tegnes i halv opløsning og skaleres op uden udjævning, som banen.
  import { G, LAYER_W, getScene } from '../art/biomes';

  let { zone, h = 20, dim = false }: { zone: string; /** Højden i scenens pixels (halv skærmhøjde). */ h?: number; dim?: boolean } = $props();

  function scene(cv: HTMLCanvasElement, p: { zone: string; h: number }) {
    const draw = (q: { zone: string; h: number }) => {
      const W = Math.max(40, Math.ceil(cv.clientWidth / 2)), x = cv.getContext('2d');
      if (!x) return;
      cv.width = W; cv.height = q.h;
      const sc = getScene(q.zone, W), gy = q.h - 5;
      x.imageSmoothingEnabled = false;
      x.drawImage(sc.sky, 0, gy - G);
      for (const L of sc.layers) for (let x0 = 0; x0 < W; x0 += LAYER_W) x.drawImage(L.c, x0, gy - G);
    };
    draw(p);
    return { update: draw };
  }
</script>

<canvas class:dim use:scene={{ zone, h }} style="height:{h * 2}px" aria-hidden="true"></canvas>

<style>
  canvas { display: block; width: 100%; image-rendering: pixelated; }
  canvas.dim { filter: grayscale(.9) brightness(.45); }
</style>
