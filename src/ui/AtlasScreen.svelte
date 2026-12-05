<script lang="ts" module>
  // Udsnittet huskes, mens spillet er åbent, så kortet står, hvor man slap det, når man kommer tilbage til skærmen.
  import type { AtlasView } from './atlas/draw';
  const view: AtlasView & { set: boolean } = { x: 0, y: 0, k: 0.64, set: false };
</script>

<script lang="ts">
  // Atlas (version 84): World 1 som ét stort kort, der kan trækkes rundt og zoomes (træk, knib og scroll). Kortet er talent-træet:
  // hver node er en kamp, og en erobret node er et talent, der løftes for Gold. Selve kortet tegnes i atlas/draw.ts.
  // På kortet står kun bonus-ikoner og trin. Et tryk på en node åbner dens ark (atlas/AtlasSheet.svelte, ui.atlasNode) med alt andet.
  // Øverst ligger en smal bjælke med, hvor mange noder der er erobret, hvor mange trin der er råd til, og knappen Center.
  import { onMount } from 'svelte';
  import { ATLAS_NODES, atlasConquered, atlasNode, canUpgradeNode, nodeCost, nodeOfBoss } from '../core/index';
  import { UNIT, ZOOM, clampView, drawAtlas, fitZoom, nodeAt } from './atlas/draw';
  import { game, onFrame, ui } from './game.svelte';

  let canvas: HTMLCanvasElement;
  let t = 0;
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const done = $derived(atlasConquered(game));
  /** De noder, der er råd til at løfte et trin, de billigste først. */
  const buys = $derived(ATLAS_NODES.filter(n => canUpgradeNode(game, n.id)).sort((a, b) => nodeCost(game, a.id) - nodeCost(game, b.id)));

  /** Noden, en helt står på (en boss' Landmark-node, mens den kæmper mod den). */
  const seat = (i: number) => {
    const h = game.heroes[i % game.heroes.length]!, f = h.fight;
    return (f.mode === 'boss' && f.boss ? nodeOfBoss(f.boss) : undefined) ?? atlasNode(h.target);
  };

  // En blød tur hen til et punkt (Center, og når et ark åbnes for en node uden for skærmen).
  let fly: { x0: number; y0: number; k0: number; x1: number; y1: number; k1: number; p: number } | null = null;
  function flyTo(x: number, y: number, k = Math.max(view.k, ZOOM.home)) {
    fly = { x0: view.x, y0: view.y, k0: view.k, x1: x, y1: y, k1: k, p: still ? 1 : 0 };
  }
  /** Flyver, så et punkt står i den øverste del af kortet (over et åbent ark). */
  function above(x: number, y: number) {
    flyTo(x, y + (canvas.clientHeight * 0.22) / view.k, view.k);
  }
  let turn = 0;
  /** Center: kortet flyver hen til en helt. Med flere helte skifter den mellem dem. */
  function center() {
    const n = seat(turn++);
    flyTo(n.x * UNIT, n.y * UNIT, ZOOM.home);
  }
  let buyTurn = 0;
  /** Guldprikken i bjælken: hen til en node, der kan løftes, og åbn dens ark. */
  function nextBuy() {
    const n = buys[buyTurn++ % Math.max(1, buys.length)];
    if (!n) return;
    ui.atlasNode = n.id;
    above(n.x * UNIT, n.y * UNIT);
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
    if (at && pts.size === 0 && moved < 9 && performance.now() - downAt < 600) {
      const n = nodeAt(view, canvas.clientWidth, canvas.clientHeight, at.x, at.y);
      ui.atlasNode = n ? n.id : null;
      if (n) above(n.x * UNIT, n.y * UNIT);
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
    // Første gang står kortet om den første helt. Et ark, der er bedt om udefra (fx fra "While you were away"), får sin node i midten.
    if (!view.set) { const n = seat(0); view.x = n.x * UNIT; view.y = n.y * UNIT; view.k = ZOOM.home; view.set = true; }
    if (ui.atlasNode) { const n = atlasNode(ui.atlasNode); view.x = n.x * UNIT; view.y = n.y * UNIT; }
    canvas.addEventListener('wheel', wheel, { passive: false });
    const off = onFrame((_dt, real) => {
      t += real;
      if (fly) {
        fly.p = Math.min(1, fly.p + real / 0.32);
        const e = 1 - Math.pow(1 - fly.p, 3);
        view.x = fly.x0 + (fly.x1 - fly.x0) * e; view.y = fly.y0 + (fly.y1 - fly.y0) * e; view.k = fly.k0 + (fly.k1 - fly.k0) * e;
        if (fly.p >= 1) fly = null;
      }
      clampView(view, canvas.clientWidth, canvas.clientHeight);
      drawAtlas(canvas, game, view, { selected: ui.atlasNode, t, still });
    });
    return () => { off(); canvas.removeEventListener('wheel', wheel); };
  });
</script>

<div class="atlas">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions, a11y_no_interactive_element_to_noninteractive_role -->
  <canvas bind:this={canvas} tabindex="0" role="application" aria-label="Atlas of World 1. {done} of {ATLAS_NODES.length} nodes conquered. Drag to move, pinch or scroll to zoom, tap a node for details."
    onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onkeydown={key}></canvas>
  <div class="top">
    <button type="button" class="chip count" onclick={() => { ui.atlasNode = null; ui.atlasBonuses = true; }} aria-label="{done} of {ATLAS_NODES.length} nodes conquered. Show Atlas Bonuses"><b>{done}</b><span>/{ATLAS_NODES.length}</span><svg viewBox="0 0 8 8" aria-hidden="true"><path d="M2.5 1.2 5.5 4 2.5 6.8" /></svg></button>
    {#if buys.length}
      <button type="button" class="chip buy" onclick={nextBuy} aria-label="{buys.length} {buys.length === 1 ? 'node' : 'nodes'} can be upgraded. Show the next"><i></i>{buys.length}</button>
    {/if}
    <button type="button" class="chip ctr" onclick={center}>Center</button>
  </div>
</div>

<style>
  .atlas { position: relative; height: 100%; overflow: hidden; background: #0c0b19; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; outline: none; }
  canvas:active { cursor: grabbing; }
  canvas:focus-visible { box-shadow: inset 0 0 0 2px var(--accent); }
  /* Den smalle bjælke øverst: tallene til venstre og Center til højre. Den ligger oven på kortet og lader resten være frit. */
  .top { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: 8px; padding: 8px var(--gutter-r) 8px var(--gutter-l); pointer-events: none;
    background: linear-gradient(180deg, rgba(12, 11, 25, .92), rgba(12, 11, 25, 0)); }
  .top > * { pointer-events: auto; }
  /* Tælleren er en pille som Center, så noderne ikke står oven i den, når kortet trækkes. Et tryk åbner Atlas Bonuses. */
  .chip.count { display: inline-flex; align-items: center; gap: 1px; padding: 0 9px 0 11px; font: 700 12px/1 var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; letter-spacing: .02em; }
  /* Tallet og "/71" har samme størrelse og linjehøjde, så de står snorlige som "Center" (version 89). Kun farven skiller dem. */
  .count b, .count span { font: inherit; line-height: 1; }
  .count b { color: var(--hero); }
  .count svg { flex: none; width: 8px; height: 8px; margin-left: 5px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  .chip { height: 28px; padding: 0 11px; border-radius: 999px; border: 1px solid rgba(160, 150, 240, .35); background: rgba(16, 14, 34, .86); color: var(--ink); font: 700 11px var(--f-mono); letter-spacing: .04em; cursor: pointer; }
  .ctr { margin-left: auto; }
  .buy { display: inline-flex; align-items: center; gap: 6px; border-color: color-mix(in srgb, var(--gold) 60%, transparent); color: var(--gold); font-variant-numeric: tabular-nums; }
  .buy i { width: 7px; height: 7px; border-radius: 50%; background: var(--gold); box-shadow: 0 0 6px var(--gold); }
</style>
