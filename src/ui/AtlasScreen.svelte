<script lang="ts" module>
  // Udsnittet huskes, mens spillet er åbent, så kortet står, hvor man slap det, når man kommer tilbage til skærmen.
  import type { AtlasView } from './atlas/draw';
  const view: AtlasView & { set: boolean } = { x: 0, y: 0, k: 0.55, set: false };
</script>

<script lang="ts">
  // Kortet tegnes i atlas/draw.ts, og et tryk åbner nodens ark i atlas/AtlasSheet.svelte.
  import { onMount } from 'svelte';
  import { ATLAS_NODES, atlasConquered, atlasNode, atlasNear, conquered, onTrail, trailUnlocked } from '../core/index';
  import { UNIT, ZOOM, clampView, drawAtlas, fitZoom, nodeAt } from './atlas/draw';
  import { panel } from './atlas/AtlasPanel.svelte';
  import { atlasLocation, currentRing, goalNode } from './goal';
  import { pathToNode, previewTrail, trackedNode } from './tracking.svelte';
  import { game, onFrame, ui } from './game.svelte';

  let canvas: HTMLCanvasElement;
  let t = 0;
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const done = $derived(atlasConquered(game));
  const ring = $derived(ui.atlasNode ? atlasNode(ui.atlasNode).band : currentRing(game));
  const tracked = $derived(trackedNode()?.id);
  const target = $derived(ui.atlasNode ?? tracked);
  const active = $derived(game.heroes.filter(onTrail));
  const destination = $derived(tracked && !conquered(game, tracked) ? tracked : goalNode(game, null)?.id);
  const preview = $derived(ui.atlasNode ? previewTrail(ui.atlasNode) : undefined);
  const route = $derived.by(() => {
    if (!target || (!ui.atlasNode && active.length)) return [];
    const steps = previewTrail(target);
    if (!steps) return pathToNode(target);
    const origin = atlasNear(steps[0]!).find(n => conquered(game, n));
    return [...(origin ? [origin] : []), ...steps, ...(steps.at(-1) === target ? [] : [target])];
  });
  // Giv plads til begge sider af første ring på telefonen.
  const homeZoom = () => Math.min(ZOOM.home, Math.max(.41, (canvas.clientWidth - 66) / 670), Math.max(.41, (canvas.clientHeight - 130) / 820));
  const seat = (i: number) => atlasLocation(game.heroes[i % game.heroes.length]!);

  // En blød tur hen til et punkt (Center, og når et ark åbnes for en node uden for skærmen).
  let fly: { x0: number; y0: number; k0: number; x1: number; y1: number; k1: number; p: number } | null = null;
  function flyTo(x: number, y: number, k = Math.max(view.k, ZOOM.home)) {
    fly = { x0: view.x, y0: view.y, k0: view.k, x1: x, y1: y, k1: k, p: still ? 1 : 0 };
  }
  let turn = 0;
  /** Center: kortet flyver hen til en helt. Med flere helte skifter den mellem dem. */
  function center() {
    ui.atlasNode = null;
    const n = seat(turn++);
    flyTo(n.x * UNIT, n.y * UNIT, homeZoom());
  }
  let trailTurn = 0;
  function showTrail() {
    const hero = active[trailTurn++ % Math.max(1, active.length)];
    ui.atlasNode = hero?.target ?? destination ?? null;
  }

  // ----- træk, knib og tryk -----
  const pts = new Map<number, { x: number; y: number }>();
  let moved = 0, pinch = 0, downAt = 0;
  const local = (e: PointerEvent | WheelEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function zoomAt(px: number, py: number, k: number) {
    const w = canvas.clientWidth, h = canvas.clientHeight, before = { x: view.x + (px - w / 2) / view.k, y: view.y + (py - h / 2) / view.k };
    view.k = Math.max(fitZoom(w, h), Math.min(ZOOM.max, k));
    view.x = before.x - (px - w / 2) / view.k;
    view.y = before.y - (py - h / 2) / view.k;
    clampView(view, w, h);
  }
  function down(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    fly = null;
    if (pts.size === 1) { moved = 0; downAt = performance.now(); }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y); moved = 99; }
  }
  function move(e: PointerEvent) {
    const was = pts.get(e.pointerId);
    if (!was) return;
    const now = local(e);
    pts.set(e.pointerId, now);
    if (pts.size === 1) {
      moved += Math.abs(now.x - was.x) + Math.abs(now.y - was.y);
      view.x -= (now.x - was.x) / view.k;
      view.y -= (now.y - was.y) / view.k;
      clampView(view, canvas.clientWidth, canvas.clientHeight);
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (pinch > 0 && d > 0) zoomAt((a!.x + b!.x) / 2, (a!.y + b!.y) / 2, view.k * (d / pinch));
      pinch = d;
    }
  }
  function up(e: PointerEvent) {
    const at = pts.get(e.pointerId);
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = 0;
    // Et tryk (ikke et træk) åbner arket for den node, der ligger under fingeren, og kortet glider, så noden står frit over arket.
    if (e.type !== 'pointercancel' && at && pts.size === 0 && moved < 9 && performance.now() - downAt < 600) {
      const n = nodeAt(view, canvas.clientWidth, canvas.clientHeight, at.x, at.y);
      ui.atlasNode = n ? n.id : null;
    }
  }
  function wheel(e: WheelEvent) {
    e.preventDefault();
    fly = null;
    const p = local(e);
    zoomAt(p.x, p.y, view.k * Math.exp(-e.deltaY * 0.0016));
  }
  /** Tastaturet: pile flytter kortet, og plus og minus zoomer. */
  function key(e: KeyboardEvent) {
    const step = 90 / view.k, w = canvas.clientWidth, h = canvas.clientHeight;
    if (e.key === 'ArrowLeft') view.x -= step;
    else if (e.key === 'ArrowRight') view.x += step;
    else if (e.key === 'ArrowUp') view.y -= step;
    else if (e.key === 'ArrowDown') view.y += step;
    else if (e.key === '+' || e.key === '=') zoomAt(w / 2, h / 2, view.k * 1.25);
    else if (e.key === '-') zoomAt(w / 2, h / 2, view.k / 1.25);
    else return;
    e.preventDefault();
    clampView(view, w, h);
  }

  onMount(() => {
    if (!view.set) {
      const n = seat(0);
      view.x = n.x * UNIT; view.y = n.y * UNIT - 55; view.k = homeZoom(); view.set = true;
    }
    let previous: string | null = null;
    let previousHeight = 0;
    let previousPath = '';
    let initial = true;
    let lastDraw = -1;
    canvas.addEventListener('wheel', wheel, { passive: false });
    const off = onFrame((_dt, real) => {
      t += real;
      // En valgt node placeres midt mellem overskriften og arket, også når man kommer fra Overview.
      const sheetHeight = ui.atlasNode ? panel.height : 0;
      const path = preview ? route.join('/') : '';
      if (ui.atlasNode && (previous !== ui.atlasNode || sheetHeight !== previousHeight || path !== previousPath)) {
        const points = preview ? route.map(atlasNode) : [atlasNode(ui.atlasNode)];
        const xs = points.map(n => n.x * UNIT), ys = points.map(n => n.y * UNIT);
        const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
        // Keep the entire chosen path above the sheet, including the first step.
        const k = preview
          ? Math.max(fitZoom(canvas.clientWidth, canvas.clientHeight), Math.min(ZOOM.home,
            (canvas.clientWidth - 90) / Math.max(1, right - left),
            (canvas.clientHeight - sheetHeight - 132) / Math.max(1, bottom - top)))
          : initial ? homeZoom() : Math.max(view.k, homeZoom());
        const x = (left + right) / 2, y = (top + bottom) / 2 + (sheetHeight - 64) / (2 * k);
        if (initial) { view.x = x; view.y = y; view.k = k; }
        else flyTo(x, y, k);
      }
      previous = ui.atlasNode;
      previousHeight = sheetHeight;
      previousPath = path;
      initial = false;
      if (fly) {
        fly.p = Math.min(1, fly.p + real / 0.32);
        const e = 1 - Math.pow(1 - fly.p, 3);
        view.x = fly.x0 + (fly.x1 - fly.x0) * e; view.y = fly.y0 + (fly.y1 - fly.y0) * e; view.k = fly.k0 + (fly.k1 - fly.k0) * e;
        if (fly.p >= 1) fly = null;
      }
      clampView(view, canvas.clientWidth, canvas.clientHeight);
      // Panorering og zoom følger hvert frame. Et kort i ro behøver kun opdatere glød og status.
      if (!fly && !pts.size && t - lastDraw < (still ? .1 : 1 / 30)) return;
      lastDraw = t;
      drawAtlas(canvas, game, view, { selected: ui.atlasNode, tracked, route, preview, t, still });
    });
    return () => { off(); canvas.removeEventListener('wheel', wheel); };
  });
</script>

<div class="atlas">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions, a11y_no_interactive_element_to_noninteractive_role -->
  <canvas bind:this={canvas} tabindex="0" role="application" aria-label="Atlas of World 1. {done} of {ATLAS_NODES.length} nodes conquered. Drag to move, pinch or scroll to zoom, tap a node for details."
    onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onkeydown={key}></canvas>
  <header>
    <h1>Atlas</h1>
    <span class="chapter">Ring {ring}</span>
    <div class="controls">
      {#if (trailUnlocked(game) && destination) || active.length}
        <button type="button" class="trail" onclick={showTrail} title="View trail">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 16h8a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h8m-3-3 3 3-3 3" /></svg>
          Trail{active.length ? ' · ' + active.length : ''}
        </button>
      {/if}
      <button type="button" onclick={center} title="Center on hero" aria-label="Center on {game.heroes.length > 1 ? 'next hero' : 'hero'}">
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.8" /><path d="M10 1v4m9 5h-4m-5 9v-4m-9-5h4" /><circle cx="10" cy="10" r="1.25" fill="currentColor" /></svg>
      </button>
      <button type="button" class="count" onclick={() => { ui.atlasNode = null; ui.atlasBonuses = true; }} aria-label="{done} of {ATLAS_NODES.length} nodes conquered. Show Atlas Bonuses">
        <i style:--progress="{100 * done / ATLAS_NODES.length}%" aria-hidden="true"></i>{done}/{ATLAS_NODES.length}
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg>
      </button>
    </div>
  </header>
</div>

<style>
  .atlas { position: relative; height: 100%; overflow: hidden; background: #080f24; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; outline: none; }
  canvas:active { cursor: grabbing; }
  canvas:focus-visible { box-shadow: inset 0 0 0 2px var(--accent); }
  header { position: absolute; inset: 0 0 auto; display: flex; align-items: center; padding: 0 var(--gutter-r) 12px var(--gutter-l); height: 76px; gap: 12px; pointer-events: none;
    background: linear-gradient(180deg, #0b1229fa, #0b1229da 49%, #0b122900); }
  h1 { margin: 0; font: 600 33px/1 var(--f-title); letter-spacing: -.025em; }
  .chapter { padding-left: 12px; border-left: 1px solid #596078; color: var(--gold); font: 700 11px/1 var(--f-ui); text-transform: uppercase; letter-spacing: .14em; white-space: nowrap; }
  .controls { display: flex; align-items: center; margin-left: auto; gap: 3px; pointer-events: auto; }
  button { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 40px; padding: 0; color: #cad5eb;
    font: 700 13px/1 var(--f-ui); font-variant-numeric: tabular-nums; background: transparent; border: 0; cursor: pointer; }
  svg { width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .count { gap: 6px; margin-left: 5px; }
  .count svg { width: 15px; height: 15px; margin-left: -3px; }
  i { width: 20px; height: 20px; position: relative; border-radius: 50%; background: conic-gradient(var(--teal) var(--progress), #394562 0); box-shadow: 0 0 6px #93fae422; }
  i::before { content: ''; inset: 3px; position: absolute; border-radius: 50%; background: #0e152c; }
  .trail { color: var(--gold); gap: 3px; }
  .trail svg { width: 15px; height: 15px; stroke-width: 2; }
  @media (max-width: 355px) {
    header { gap: 8px; }
    h1 { font-size: 29px; }
    .chapter { padding-left: 8px; font-size: 10px; }
    .controls { gap: 0; }
    .trail svg { display: none; }
    .count { gap: 4px; margin-left: 0; }
  }
</style>
