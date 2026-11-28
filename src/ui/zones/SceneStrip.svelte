<script lang="ts">
  // En stribe af zonens eller dungeonens High-Craft Pixel Art baggrund (til kort i Zones & Dungeons).
  import { G, LAYER_W, getScene } from '../art/biomes';
  import { drawHdBg, hdBg, hdBgUrl } from '../art/hd';

  let { zone, h = 20, dim = false }: { zone: string; /** Højden i halve pixels (visningshøjde = h * 2 px). */ h?: number; dim?: boolean } = $props();

  function scene(cv: HTMLCanvasElement, p: { zone: string; h: number }) {
    let cur = p;
    const draw = (q: { zone: string; h: number }) => {
      cur = q;
      const cssW = Math.max(80, cv.clientWidth || 320);
      const cssH = q.h * 2;
      const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
      const x = cv.getContext('2d');
      if (!x) return;

      const url = hdBgUrl(q.zone);
      if (url) {
        const img = hdBg(q.zone);
        if (!img) {
          const loader = new Image();
          loader.onload = () => draw(cur);
          loader.src = url;
          return;
        }
        cv.width = Math.round(cssW * dpr);
        cv.height = Math.round(cssH * dpr);
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.imageSmoothingEnabled = false;
        drawHdBg(x, img, cssW, cssH, Math.round(cssH * 0.84), 0);
        return;
      }

      // Fallback til gamle procedurelle lag
      const W = Math.max(40, Math.ceil(cssW / 2));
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
