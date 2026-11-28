<script lang="ts">
  // En mob eller boss som High-Craft pixel-figur (med fallback til tekstgitre).
  // `shape` viser den som en mørk silhuet (en mob, der ikke er åben endnu), og `rare` viser den som Elite eller Golden Mob.
  import type { RareKind } from '../core/index';
  import { hdAura, hdEnemy, hdEnemyUrl, hdRareSprite, hdSolid, isHdBoss } from './art/hd';
  import { RARE_COLORS, enemyArt, silhouetteArt } from './art/sprites';

  let { id, scale = 2, shape = false, rare = null }: { id: string; scale?: number; shape?: boolean; rare?: RareKind | null } = $props();
  let canvas: HTMLCanvasElement;
  let tick = $state(0);

  const hasHd = $derived(!!hdEnemyUrl(id));
  const boss = $derived(isHdBoss(id));
  const legacy = $derived(enemyArt(id, shape ? null : rare));
  /** Ensartet boks-størrelse som før, så eksisterende layouts ikke hopper. */
  const boxPx = $derived(hasHd ? (boss ? 26 : 20) * scale : (legacy.size + (legacy.aura ? 2 : 0)) * scale);

  $effect(() => {
    void tick;
    const x = canvas.getContext('2d');
    if (!x) return;
    const url = hdEnemyUrl(id);
    if (url) {
      const img = hdEnemy(id);
      if (!img) {
        const loader = new Image();
        loader.onload = () => { tick++; };
        loader.src = url;
        return;
      }
      const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
      const S = Math.round(boxPx * dpr);
      canvas.width = S;
      canvas.height = S;
      x.clearRect(0, 0, S, S);
      x.imageSmoothingEnabled = false;
      const pad = Math.round(S * 0.08);
      const maxS = S - pad * 2;
      const sc = Math.min(maxS / img.naturalWidth, maxS / img.naturalHeight);
      const dw = Math.round(img.naturalWidth * sc);
      const dh = Math.round(img.naturalHeight * sc);
      const dx = Math.round((S - dw) / 2);
      const dy = Math.round(S - pad - dh);
      if (!shape && rare) {
        const aura = hdAura(img, rare === 'elite' ? RARE_COLORS.elite : '#ffe27a');
        const ap = Math.max(2, Math.round(3 * sc));
        x.globalAlpha = 0.75;
        x.drawImage(aura, dx - ap, dy - ap, dw + ap * 2, dh + ap * 2);
        x.globalAlpha = 1;
      }
      const src = shape ? hdSolid(img, '#3a3166') : rare ? hdRareSprite(img, rare) : img;
      x.drawImage(src, dx, dy, dw, dh);
      return;
    }

    // Fallback til gamle 16x16 tekstgitre
    const a = legacy, p = a.aura ? 1 : 0;
    canvas.width = a.size + p * 2;
    canvas.height = a.size + p * 2;
    x.clearRect(0, 0, canvas.width, canvas.height);
    if (a.aura) { x.globalAlpha = .7; x.drawImage(a.aura[0]!, 0, 0); x.globalAlpha = 1; }
    x.drawImage(shape ? silhouetteArt(id) : a.frames[0]!, p, p);
  });
</script>

<canvas bind:this={canvas} style="width:{boxPx}px;height:{boxPx}px" aria-hidden="true"></canvas>

<style>
  canvas { image-rendering: crisp-edges; image-rendering: pixelated; flex: none; display: block; }
</style>
