<script lang="ts">
  // Overworld-kortet: World 1 som en ø i pixel art, som man trækker rundt på. Indgangen til Zones.
  // Hver zone har et mærke med navn, level-spænd og drops, bossen står på stien ud af zonen, og heltene står, hvor de farmer.
  // Låste egne ligger i tåge og viser kun kravet. Et tryk på et mærke eller på selve egnen vælger zonen.
  import { onMount } from 'svelte';
  import { BOSSES, WORLDS, ZONES, bossDef, heroMount, bossStatus, mobDef, zoneLevels, zoneOpen } from '../core/index';
  import Icon, { type IconName } from './Icon.svelte';
  import { shadowOf } from './art/biomes';
  import { heroArt, mountArt } from './art/sprites';
  import { MAP_H, MAP_SCALE, MAP_W, SPOTS, WARDEN_SPOT, worldMap } from './art/worldmap';
  import { game, ui } from './game.svelte';
  import { slotDef, tierClass } from './labels';

  let { onpick }: { onpick: (zone: string) => void } = $props();

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  const zones = ZONES.filter(z => SPOTS[z.id]);
  const warden = WORLDS[0]!.warden;

  const open = $derived(zones.filter(z => zoneOpen(game, z.id)).map(z => z.id));
  const defeated = $derived(BOSSES.filter(b => game.defeated[b.id]).map(b => b.id));
  const map = $derived(worldMap(open, defeated));
  /** The Warden kan først ses, når alle zoner er åbne. */
  const wardenOpen = $derived(open.length === zones.length);

  /** Hvor hver helt står: i den zone, den farmer, eller i bossens zone under et bossforsøg. Helten, der har et mount, rider på kortet. */
  const heroes = $derived(game.heroes.flatMap((h, i) => {
    const zone = h.fight.mode === 'boss' && h.fight.boss ? bossDef(h.fight.boss).zone : mobDef(h.target).zone;
    const s = SPOTS[zone];
    // To helte i samme zone står ved siden af hinanden.
    const n = game.heroes.slice(0, i).filter(o => (o.fight.mode === 'boss' && o.fight.boss ? bossDef(o.fight.boss).zone : mobDef(o.target).zone) === zone).length;
    return s ? [{ h, zone, x: s.hero[0] + n * 26, y: s.hero[1], mount: heroMount(game, h)?.def.id ?? null, variant: i }] : [];
  }));

  let box: HTMLElement;
  let canvas: HTMLCanvasElement;

  $effect(() => {
    const m = map, x = canvas.getContext('2d');
    if (!x) return;
    canvas.width = MAP_W;
    canvas.height = MAP_H;
    x.drawImage(m.canvas, 0, 0);
  });

  /** Tegner helten i zonens skyggefarve på et lille lærred. */
  function paint(node: HTMLCanvasElement, at: { zone: string; mount: string | null; variant: number }) {
    const draw = (p: { zone: string; mount: string | null; variant: number }) => {
      const sh = shadowOf(p.zone);
      const f = p.mount ? mountArt(p.mount, sh, p.variant).ridden[0]! : heroArt(sh, p.variant).frames[0]!, x = node.getContext('2d');
      node.width = f.width;
      node.height = f.height;
      node.style.width = f.width * MAP_SCALE + 'px';
      node.style.height = f.height * MAP_SCALE + 'px';
      x?.drawImage(f, 0, 0);
    };
    draw(at);
    return { update: draw };
  }

  const at = (x: number, y: number) => `left:${x * MAP_SCALE}px;top:${y * MAP_SCALE}px`;

  // Kortet åbner med den valgte helt i midten.
  onMount(() => {
    const me = heroes[Math.min(ui.hero, heroes.length - 1)];
    const [x, y] = me ? [me.x, me.y] : SPOTS.meadow!.hero;
    box.scrollLeft = x * MAP_SCALE - box.clientWidth / 2;
    box.scrollTop = y * MAP_SCALE - box.clientHeight / 2;
  });

  // Træk med musen flytter kortet. Fingre og hjul bruger browserens egen scroll. Et træk tæller ikke som et tryk.
  let drag: [number, number, number, number] | null = null;
  let moved = false;
  let dragging = $state(false);
  function down(e: PointerEvent) {
    moved = false;
    if (e.pointerType === 'mouse' && e.button === 0) drag = [e.clientX, e.clientY, box.scrollLeft, box.scrollTop];
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
    if (Math.abs(dx) + Math.abs(dy) > 5) { moved = true; dragging = true; }
    box.scrollLeft = drag[2] - dx;
    box.scrollTop = drag[3] - dy;
  }
  function up() { drag = null; dragging = false; }

  function pick(zone: string) { if (!moved) onpick(zone); }
  function tap(e: MouseEvent) {
    if (moved) return;
    const r = canvas.getBoundingClientRect();
    const zone = map.zoneAt((e.clientX - r.left) / MAP_SCALE, (e.clientY - r.top) / MAP_SCALE);
    if (zone) onpick(zone);
  }
</script>

<svelte:window onpointermove={move} onpointerup={up} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="mapbox" class:dragging bind:this={box} onpointerdown={down}>
  <div class="map" style="width:{MAP_W * MAP_SCALE}px;height:{MAP_H * MAP_SCALE}px">
    <!-- Et tryk på selve egnen vælger zonen. Mærkerne er knapper, så kortet også kan bruges med tastatur. -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <canvas bind:this={canvas} onclick={tap} aria-label="Map of World 1"></canvas>

    {#each zones as z (z.id)}
      {@const lv = zoneLevels(z)}
      {@const isOpen = open.includes(z.id)}
      {@const s = SPOTS[z.id]!}
      <button type="button" class="zl" class:locked={!isOpen} style={at(s.label[0], s.label[1])} onclick={() => pick(z.id)}>
        <b class="zn">{z.name}</b>
        <span class="zv">Lv {lv.min}–{lv.max}</span>
        {#if isOpen}
          <span class="zd">
            {#each z.mobs as m (m.id)}
              <span class="d {tierClass(m.drop.tier)}" title="{m.name}: {slotDef(m.drop.slot).item} T{m.drop.tier}"><Icon name={ICON[m.drop.slot]!} size={12} />T{m.drop.tier}</span>
            {/each}
          </span>
          <span class="go">Open <b>›</b></span>
        {:else}
          <span class="zk"><Icon name="lock" size={12} />Defeat {bossDef(z.unlockedBy!).name}</span>
        {/if}
      </button>

      {#if isOpen && !game.defeated[z.boss.id]}
        <span class="bm" class:ready={bossStatus(game, z.boss.id) === 'ready'} style={at(s.boss[0], s.boss[1] + 6)}>{z.boss.name}</span>
      {/if}
    {/each}

    <button type="button" class="zl small" class:locked={!wardenOpen} style={at(WARDEN_SPOT.label[0], WARDEN_SPOT.label[1])} onclick={() => pick('warden')}>
      <b class="zn">{warden.name}</b>
      {#if !wardenOpen}<span class="zk"><Icon name="lock" size={12} />Beyond Caves</span>
      {:else if game.defeated[warden.id]}<span class="zv ok">Defeated</span>
      {:else}<span class="zv enemy">Warden</span>{/if}
      {#if wardenOpen}<span class="go">Open <b>›</b></span>{/if}
    </button>

    {#each heroes as m (m.h.id)}
      <span class="hm" style={at(m.x, m.y)}>
        <i>{m.h.name}</i>
        <canvas use:paint={{ zone: m.zone, mount: m.mount, variant: m.variant }}></canvas>
      </span>
    {/each}
  </div>
</div>

<style>
  .mapbox { flex: 1 1 0; min-height: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: none; cursor: grab; background: #2f5aa3; border-top: 1.5px solid var(--ink); }
  .mapbox::-webkit-scrollbar { display: none; }
  .mapbox.dragging { cursor: grabbing; }
  .map { position: relative; }
  .map > canvas { display: block; width: 100%; height: 100%; image-rendering: crisp-edges; image-rendering: pixelated; }

  /* Mærkerne er almindeligt UI oven på kortet, så teksten står skarpt. */
  .zl { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 6px 9px 7px; text-align: left; white-space: nowrap; cursor: pointer;
    background: color-mix(in srgb, var(--bg) 88%, transparent); color: var(--ink); border: 1.5px solid var(--ink); border-radius: 10px; }
  .zl.locked { border-style: dashed; border-color: var(--rule); color: var(--muted); }
  /* En åben zone har en fyldt knap i handlingens farve, så det er tydeligt, at mærket kan trykkes. */
  .go { align-self: stretch; display: flex; align-items: center; justify-content: center; gap: 5px; margin-top: 4px; padding: 5px 10px; border-radius: 7px;
    background: var(--accent); color: var(--on-accent); font: 700 11px var(--f-mono); letter-spacing: .04em; }
  .go b { font-size: 14px; line-height: .8; }
  .zl:hover .go, .zl:focus-visible .go { filter: brightness(1.12); }
  .zl:active { transform: translate(-50%, -50%) scale(.97); }
  .zl.small .go { padding: 3px 8px; font-size: 10px; }
  .zl.small { padding: 4px 8px 5px; }
  .zn { font: 700 14px var(--f-mono); line-height: 1.1; }
  .zl.small .zn { font-size: 12px; }
  .zv { font: 600 10px var(--f-mono); color: var(--muted); }
  .zv.ok { color: var(--hero); }
  .zv.enemy { color: var(--enemy); }
  .zd { display: flex; gap: 4px; margin-top: 2px; }
  .d { display: inline-flex; align-items: center; gap: 2px; font: 700 9px var(--f-mono); border: 1px solid currentColor; border-radius: 5px; padding: 1px 4px 1px 2px; }
  .zk { display: inline-flex; align-items: center; gap: 4px; font: 600 10px var(--f-mono); }

  .bm { position: absolute; transform: translate(-50%, 0); font: 700 9px var(--f-mono); letter-spacing: .04em; padding: 2px 6px; border-radius: 5px; white-space: nowrap; pointer-events: none;
    background: var(--bg); color: var(--enemy); border: 1px solid var(--enemy); }
  /* En boss, der kan udfordres, er fyldt ud. */
  .bm.ready { background: var(--enemy); color: var(--on-accent); }

  .hm { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 1px; pointer-events: none; }
  .hm i { font: 700 9px var(--f-mono); font-style: normal; padding: 1px 5px; border-radius: 4px; background: var(--hero); color: var(--on-accent); white-space: nowrap; }
  .hm canvas { display: block; image-rendering: crisp-edges; image-rendering: pixelated; animation: bob 1.1s steps(2, end) infinite; }
  @keyframes bob { 50% { transform: translateY(-2px); } }
  @media (prefers-reduced-motion: reduce) { .hm canvas { animation: none; } }
</style>
